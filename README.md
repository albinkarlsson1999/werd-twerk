# Werd Twerk

Ett ordspel för två spelare i webbläsaren, där man turas om att lägga ord på ett bräde. Spelet är inspirerat av Wordfeud men har egen design och eget namn, och har ingen koppling till Wordfeud.

> **Byggt med Claude Code.** Det här är mitt första repo där jag använder [Claude Code](https://claude.com/claude-code), Anthropics AI-verktyg för kodning. En stor del av koden är skriven av AI. Läs mer under [Så används Claude Code](#så-används-claude-code).

## Status

Under utveckling, går inte att spela ännu.

- [x] Grundstruktur: React-klienten når Express-servern
- [ ] Spelregler med tester
- [ ] Svensk ordlista
- [ ] Databas
- [ ] API för partier och drag
- [ ] Spelvy

## Teknik

- **Frontend:** React med Vite
- **Backend:** Node.js med Express
- **Tester:** Vitest
- **Databas:** MySQL (planerad)

## Kom igång

Du behöver Node.js och npm. Projektet utvecklas med Node.js 24.

```bash
git clone https://github.com/albinkarlsson1999/werd-twerk.git
cd werd-twerk
npm --prefix server install
npm --prefix client install
```

Starta sedan servern och klienten i varsin terminal från projektroten:

```bash
npm --prefix server run dev
npm --prefix client run dev
```

Öppna http://localhost:5173. Sidan ska visa "Servern är igång".

### Andra kommandon

| Kommando | Gör |
| --- | --- |
| `npm --prefix server test` | Kör testerna (inga skrivna ännu) |
| `npm --prefix client run build` | Bygger klienten |
| `npm --prefix client run lint` | Letar efter vanliga kodfel |

## Struktur

- `server/`: Express-backend, och senare även spelregler och databas
- `client/`: React-frontend
- `CLAUDE.md`: projektets instruktioner till Claude Code

## Så används Claude Code

Syftet med projektet är att lära mig, och att vara öppen med vad jag gjort själv och vad jag fått hjälp med.

- **Hittills:** jag har bestämt idén, tekniken och arbetssättet. Claude Code har föreslagit planen och skrivit koden för grundstrukturen, samt den här README:n.
- **I historiken:** commits där Claude har hjälpt till är märkta med `Co-Authored-By: Claude`.
- **Arbetssätt:** reglerna som Claude ska följa i projektet står i [CLAUDE.md](CLAUDE.md).

## Ordlista och licens

Ordvalideringen ska bygga på den svenska ordlistan från `yeager/hunspell-sv` (sv_SE), som används under LGPL-3.0. Ordlistan ingår inte i repot ännu.
