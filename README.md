# Werd Twerk

Ett ordspel för två spelare i webbläsaren, där man turas om att lägga ord på ett bräde. Spelet är inspirerat av Wordfeud men har egen design och eget namn, och har ingen koppling till Wordfeud.

> **Byggt med Claude Code.** All kod i det här repot är skriven av [Claude Code](https://claude.com/claude-code), Anthropics AI-verktyg för kodning. Jag styr arbetet med promptar, och gör projektet för att lära mig prompta. Läs mer under [Så används Claude Code](#så-används-claude-code).

## Status

Färdigt att spela. Spelet körs på min hemserver, bakom en inloggning, och är inte öppet för allmänheten.

- [x] Grundstruktur: React-klienten når Express-servern
- [x] Spelregler med tester
  - [x] Brickpåse
  - [x] Bräde med bonusrutor
  - [x] Giltig placering av brickor
  - [x] Ord som bildas av ett drag
  - [x] Brickställ och byte av brickor
  - [x] Poäng
  - [x] Turordning, pass och byte
  - [x] Spelslut och slutpoäng
- [x] Svensk ordlista
- [x] Databas
- [x] API för partier och drag
- [x] Spelvy
- [x] Publicering på hemserver

## Spelregler

- Varje spelare har sju brickor. Påsen innehåller 100, varav två blanka som kan bli valfri bokstav men ger 0 poäng.
- Första ordet ska täcka mittrutan. Senare drag ska ligga intill brickor på brädet.
- Alla ord som bildas måste finnas i ordlistan, och alla ger poäng.
- Bonusrutor gäller bara i det drag då de täcks. Bokstavsbonus räknas före ordbonus.
- Den som lägger alla sju brickor i ett drag får 40 extra poäng.
- I stället för att lägga ett ord kan man passa, eller byta brickor om minst sju finns kvar i påsen.
- Partiet slutar när påsen är tom och en spelare har lagt sin sista bricka, efter tre pass i rad, eller när någon ger upp.
- Om partiet slutar utan att någon ger upp dras poängen för kvarvarande brickor av. Den som blev av med alla sina brickor får motståndarens avdrag som pluspoäng.

Reglerna finns som testade funktioner på servern, och används av API:t med den svenska ordlistan.

## Teknik

- **Frontend:** React med Vite
- **Backend:** Node.js med Express
- **Tester:** Vitest
- **Databas:** MySQL 8.4 i Docker

## Kom igång

Du behöver Node.js, npm och Docker. Projektet utvecklas med Node.js 24.

```bash
git clone https://github.com/albinkarlsson1999/werd-twerk.git
cd werd-twerk
npm --prefix server install
npm --prefix client install
npm --prefix server run build:words
cp .env.example .env
```

Välj ett lösenord och skriv in det som `DB_PASSWORD` i `.env`. Starta sedan databasen och skapa tabellerna:

```bash
docker compose up -d --wait
npm --prefix server run migrate
```

Databasen går bara att nå från den egna datorn, på port 3308.

Starta servern och klienten i varsin terminal från projektroten:

```bash
npm --prefix server run dev
npm --prefix client run dev
```

Öppna http://localhost:5173 och klicka på **Nytt parti**. Öppna inbjudningslänken i ett annat fönster för att spela mot dig själv.

### Köra som i drift

Servern kan leverera den byggda klienten själv, så att allt ligger på samma adress:

```bash
npm --prefix client run build
npm --prefix server start
```

Öppna http://localhost:3000. Ligger servern bakom en proxy ska `TRUSTED_PROXIES` i `.env` vara antalet proxyservrar, så att varje besökare räknas för sig. En besökare kan skapa 20 partier i timmen och göra 300 anrop i minuten.

### Köra på en hemserver

Spelet kan köras med Docker bakom en Cloudflare Tunnel, utan att någon port öppnas i routern.

1. Skapa en inloggning i Cloudflare Access för spelets adress. Gör det först, annars är spelet öppet för alla.
2. Skapa en tunnel och låt den peka på `http://app:3000`.
3. Kopiera `.env.example` till `.env` och fyll i `DB_PASSWORD` och `TUNNEL_TOKEN`. Byt inte `DB_PASSWORD` efter första starten, för databasen behåller det gamla lösenordet.
4. Starta:

```bash
docker compose --profile server up -d --build
```

Kontrollera i ett privat fönster att inloggningen visas. Den som blir inbjuden behöver logga in innan inbjudningslänken öppnas.

Uppdatera spelet genom att köra `git pull` och sedan samma kommando igen.

## Så spelar du

1. Dra en bricka till brädet, eller klicka på den och sedan på en ruta. Dra den vidare för att flytta den. Klicka på den eller dra ut den från brädet för att ta tillbaka den.
2. Knappen **Lägg ord** visar hur många poäng draget ger, även när du planerar på motståndarens tur. Den säger inte om ordet finns i ordlistan. Klicka på den när ordet är klart. En blank bricka får sin bokstav när du lägger den.
3. På mobilen zoomar du brädet genom att nypa med två fingrar eller klicka på **Zooma in**. Dina brickor ligger kvar längst ner.
4. Sidan uppdateras av sig själv när motståndaren har gjort sitt drag.

Länken till ditt parti är hemlig: den som har den kan spela som du.

### Lägga spelet på hemskärmen

- **Android (Chrome):** öppna menyn och välj **Lägg till på startskärmen** eller **Installera app**.
- **iPhone (Safari):** tryck på dela-knappen och välj **Lägg till på hemskärmen**.

På iPhone delar appen inte partier med Safari. Kopiera länken till partiet i Safari och klistra in den på appens startsida. Gör likadant med inbjudningar, eftersom länkar alltid öppnas i Safari.

### Andra kommandon

| Kommando | Gör |
| --- | --- |
| `npm --prefix server test` | Kör serverns tester, utan databas |
| `npm --prefix server run test:db` | Kör testerna mot MySQL, i en egen testdatabas |
| `npm --prefix server run migrate` | Kör nya migreringar |
| `docker compose stop` | Stoppar databasen utan att ta bort partierna |
| `npm --prefix server run build:words` | Laddar ner och bygger ordlistan |
| `npm --prefix client test` | Kör klientens tester |
| `npm --prefix client run build` | Bygger klienten |
| `npm --prefix client run lint` | Letar efter vanliga kodfel |

## API

Varje spelare får en egen hemlig nyckel (`token`) i stället för ett konto. Databasen innehåller bara hashar av nycklarna.

| Anrop | Gör |
| --- | --- |
| `GET /api/rules` | Visar bonusrutorna och vad varje bricka är värd |
| `POST /api/games` | Skapar ett parti. Svarar med `token` och en `inviteCode` till motståndaren |
| `POST /api/games/join` | Går med i ett parti med `{ "inviteCode": "..." }`. Koden fungerar en gång |
| `GET /api/games/:token` | Visar partiet, men aldrig motståndarens brickor |
| `POST /api/games/:token/moves` | Gör ett drag |

Ett drag är något av följande:

```json
{ "type": "play", "tiles": [{ "row": 7, "col": 7, "letter": "O", "isBlank": false }] }
{ "type": "exchange", "letters": ["X", "_"] }
{ "type": "pass" }
{ "type": "resign" }
```

## Struktur

- `server/`: Express-backend
- `server/game/`: spelreglerna, som rena funktioner med tester
- `server/dictionary/`: bygger och läser in ordlistan
- `server/api/`: API:t och vad varje spelare får se
- `server/storage/`: lagring av partier i MySQL, och i minnet för tester
- `server/migrations/`: databasschemat som numrerade SQL-filer
- `database/`: skript som skapar testdatabasen
- `client/src/pages/`: startsidan, inbjudan och partiet
- `client/src/components/`: bräde, brickor, dialoger och poängtavla
- `client/src/lib/`: anrop till API:t, texter och sparade partier
- `CLAUDE.md`: projektets instruktioner till Claude Code

## Så används Claude Code

**Claude Code skriver all kod i projektet**, även testerna och den här README:n. Jag använder projektet för att lära mig prompta, alltså att styra ett AI-verktyg genom att beskriva vad jag vill ha.

- **Min del:** jag har bestämt idén, tekniken och arbetssättet. Jag skriver promptarna och säger till vad som ska byggas, committas och pushas.
- **Claudes del:** föreslår planen och lösningarna, skriver kod och tester, och förklarar hur koden fungerar.
- **I historiken:** commits som Claude har gjort är märkta med `Co-Authored-By: Claude`.
- **Regler:** instruktionerna som Claude ska följa i projektet står i [CLAUDE.md](CLAUDE.md).

## Ordlista och licens

Ordvalideringen bygger på den svenska ordlistan från [yeager/hunspell-sv](https://github.com/yeager/hunspell-sv) (sv_SE), som är licensierad under [LGPL-3.0](https://www.gnu.org/licenses/lgpl-3.0.html). Copyright © 2003–2015 Göran Andersson, med senare tillägg i hunspell-sv.

Ordlistan ingår inte i repot. `npm --prefix server run build:words` laddar ner den i låsta versioner och bearbetar den till en lista med ett ord per rad:

- Alla böjningar skrivs ut, till exempel *katt*, *katten* och *kattens*.
- Egennamn, förkortningar och ord med tecken som saknas bland brickorna (som *é*, *q* och *w*) tas bort.
- Senare tillägg i hunspell-sv tas bara med om de har böjningar. De övriga är till stor del ortnamn skrivna med liten bokstav.

Sammansatta ord godkänns bara om de står i ordlistan.
