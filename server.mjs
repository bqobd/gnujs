// Lokal testserver utan beroenden: node server.mjs
// Datorn: http://localhost:8000. Mobilen: https://<datorns ip>:8443 (mikrofonen kräver https).
import http from 'node:http';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {X509Certificate} from 'node:crypto';

const ROOT = import.meta.dirname, CERTS = path.join(ROOT, '.cert');
const HTTP = 8000, HTTPS = 8443;
// Bara de här filtyperna lämnas ut, så att nyckeln och serverkoden aldrig når nätverket.
const TYPES = {'.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript', '.webmanifest':'application/manifest+json',
  '.png':'image/png', '.svg':'image/svg+xml', '.ico':'image/x-icon', '.woff2':'font/woff2', '.wav':'audio/wav', '.mp3':'audio/mpeg'};

const ips = Object.values(os.networkInterfaces()).flat().filter(a => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.')).map(a => a.address);

function openssl(args) {
  const git = [process.env.ProgramFiles, process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Programs')].filter(Boolean)
    .flatMap(d => ['mingw64', 'usr'].map(m => path.join(d, 'Git', m, 'bin', 'openssl.exe'))).filter(existsSync);
  for (const exe of ['openssl', ...git]) {
    try { return execFileSync(exe, args, {stdio: 'pipe'}); }
    catch (e) { if (e.code !== 'ENOENT') throw e; }
  }
  throw new Error('Hittar inte openssl. Installera Git för Windows, där ingår det.');
}

// Egensignerat certifikat. Görs om när datorn fått en ny ip-adress eller när det snart går ut.
function certificate() {
  const key = path.join(CERTS, 'key.pem'), crt = path.join(CERTS, 'cert.pem');
  let ok = false;
  if (existsSync(key) && existsSync(crt)) {
    const c = new X509Certificate(readFileSync(crt));
    ok = ips.every(ip => c.checkIP(ip)) && new Date(c.validTo) - Date.now() > 864e5;
  }
  if (!ok) {
    mkdirSync(CERTS, {recursive: true});
    writeFileSync(path.join(CERTS, '.gitignore'), '*\n');
    const conf = path.join(CERTS, 'openssl.cnf');
    writeFileSync(conf, `[req]\ndistinguished_name=dn\nx509_extensions=ext\nprompt=no\n[dn]\nCN=gnujS lokal test\n[ext]\nbasicConstraints=critical,CA:FALSE\nextendedKeyUsage=serverAuth\nsubjectAltName=${['DNS:localhost', 'IP:127.0.0.1', ...ips.map(ip => 'IP:' + ip)].join(',')}\n`);
    openssl(['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '365', '-config', conf, '-keyout', key, '-out', crt]);
  }
  return {key: readFileSync(key), cert: readFileSync(crt)};
}

async function serve(req, res) {
  const stop = (code, text) => res.writeHead(code, {'Content-Type': 'text/plain; charset=utf-8'}).end(text);
  if (req.method !== 'GET' && req.method !== 'HEAD') return stop(405, 'Bara GET');
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(ROOT, p), rel = path.relative(ROOT, file), type = TYPES[path.extname(file).toLowerCase()];
    if (!type || rel.split(path.sep).some(s => s.startsWith('.'))) return stop(404, 'Finns inte');
    const body = await readFile(file);
    res.writeHead(200, {'Content-Type': type, 'Content-Length': body.length, 'Cache-Control': 'no-store'}).end(req.method === 'HEAD' ? undefined : body);
  } catch { stop(404, 'Finns inte'); }
}

const fail = e => { console.error(e.code === 'EADDRINUSE' ? `Port ${e.port} är upptagen. Körs servern redan?` : e.message); process.exit(1); };

https.createServer(certificate(), serve).on('error', fail).listen(HTTPS, '0.0.0.0');
http.createServer((req, res) => {
  const host = (req.headers.host || '').replace(/:\d+$/, '');
  if (host === 'localhost' || host === '127.0.0.1') return serve(req, res);
  res.writeHead(302, {Location: `https://${host}:${HTTPS}${req.url}`}).end();   // mobilen skickas till https
}).on('error', fail).listen(HTTP, '0.0.0.0', () => {
  console.log(`Datorn:  http://localhost:${HTTP}`);
  for (const ip of ips) console.log(`Mobilen: https://${ip}:${HTTPS}`);
});
