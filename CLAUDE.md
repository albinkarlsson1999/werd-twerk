# Projekt: [appnamn]

## Syfte
Webbapp där två användare spelar ett ordspel med turordning, liknande Wordfeud.
Egen design och eget namn, ingen kopia av Wordfeud.
Projektet är också mitt första repo där jag använder Claude Code, så det ska vara tydligt vad jag gjort själv och vad jag fått hjälp med.

## Teknik
- Backend: Node.js med Express
- Databas: MySQL
- Frontend: React med Vite
- Tester: Vitest
- Ordvalidering: svensk ordlista från yeager/hunspell-sv (sv_SE, LGPL-3.0), expanderad till en platt ordlista vid byggsteget. Egennamn filtreras bort.

## Struktur
- `server/`: Express-backend, databasanslutning och spelregler
- `client/`: React-frontend byggd med Vite
- [fyll i fler mappar när de finns]

## Kommandon
- Starta frontend (utveckling): `npm run dev`
- Bygga frontend: `npm run build`
- Tester: `npm test` (i `server/` och `client/`)

## Konventioner
- Kod och variabelnamn på engelska.
- Användargränssnittet på svenska.
- Ändringar i databasschemat görs med migreringsfiler, aldrig för hand.
- Hemligheter (databaslösenord m.m.) ligger i `.env` och checkas aldrig in.
- Commit-meddelanden är korta och beskriver vad som ändrats och varför.

## Arbetssätt för Claude
- Förklara din plan innan större ändringar, och vänta på godkännande.
- Du skriver all kod. Jag använder projektet för att lära mig prompta. Ta ett steg i taget.
- Håll README:n uppdaterad när något ändras, och låt det framgå tydligt att Claude Code skriver all kod.
- Förklara vad kod gör när du föreslår den, så att jag lär mig av den.
- Lägg inte till nya beroenden utan att fråga.
- Visa SQL-förslaget innan databasschemat ändras.
- Skriv tester för spelregler och ordvalidering innan du ändrar dem.
- Committa och pusha inte utan att jag godkänt diffen först.
- Lägg aldrig in telefonnummer, lösenord eller andra privata uppgifter i kod, README eller commit-meddelanden.

## Licens och attribution
- Ordlistan kommer från yeager/hunspell-sv och används under LGPL-3.0. Källan och licensen ska stå i README:n.
