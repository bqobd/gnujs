# gnujS

Sällskapsspel (reverse singing) på svenska. Namnet är "Sjung" baklänges och skrivs alltid gnujS, med litet g och stort S. Hela appen är `index.html`: ingen byggprocess, inga beroenden utom Google Fonts.

## Köra lokalt
`node server.mjs` i mappen (inga beroenden). Mikrofonen kräver localhost eller https.
- Datorn: http://localhost:8000
- Mobilen på samma nätverk: https://datorns-ip:8443 (adressen skrivs ut vid start). Certifikatet är egensignerat, så godkänn varningen första gången.
- Certifikatet skapas i `.cert/` med openssl (följer med Git) och görs om när ip-adressen ändras. Servern lämnar bara ut filtyperna i `TYPES`.

## Publik adress
https://bqobd.github.io/gnujs/ (GitHub Pages, grenen `main`). Det som pushas till `main` blir publikt efter någon minut. Alla länkar i appen måste vara relativa, eftersom den ligger i en undermapp.

## Så hänger koden ihop
- `screen()` beskriver varje skärm (rubrik, rad, knappar) utifrån läget; `view()` ritar den.
- `step`: 0 sjung, 1 härma, 2 resultat, 3 vinnare (bara lagkamp). `mode`: duell, gissa, lag, visk, prata.
- `clean()` klipper tystnad, jämnar ut volymen och ger `{fwd, rev}`. `split()` delar i övningsbitar.
- `likeness()` ger 0–100 mot originalet: tonhöjd, klang och rytm jämförs med tidsvridning, och kostnaden delas med slumpnivån (samma försök i fel ordning), så att fel låt hamnar nära 0. Kurvan i `map` är inställd efter konstgjorda röster och behöver justeras mot riktig sång. Alla försök poängsätts, i Viskleken varje person för sig (`chain[i].score`).
- `window.claude` finns bara när sidan körs på claude.ai (sparar filer). Annars används dela-menyn eller vanlig nedladdning.
- `manifest.webmanifest` och `icons/`: hemskärmen. `icon.svg` är originalet, PNG-filerna (180, 192, 512) görs från den. Viktigt innehåll ska ligga inom mittencirkeln (80 %), Android beskär resten.

## Principer
Superlätt att använda: en huvudsak per skärm, korta svenska texter, allt ryms utan att scrolla ner till 320×568.

## Kvar att göra
1. Prova installation på hemskärmen från den publika adressen (iPhone och Android). Eventuellt egen domän.
2. Spela på varsin mobil via länk. Kräver att inspelningar sparas på en server.
3. Prova på riktig iPhone och justera poängen mot riktig sång.
