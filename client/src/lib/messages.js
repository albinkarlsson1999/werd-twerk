const list = new Intl.ListFormat('sv', { type: 'conjunction' })

const ERRORS = {
  NO_CONNECTION: 'Kunde inte nå servern. Kontrollera anslutningen och försök igen.',
  TOO_MANY_REQUESTS: 'För många försök på kort tid. Vänta en stund och försök igen.',
  GAME_NOT_FOUND: 'Partiet finns inte. Kontrollera att hela länken kom med.',
  INVITE_NOT_FOUND: 'Inbjudan gäller inte längre. Den kan redan ha använts.',
  GAME_CHANGED: 'Partiet hann ändras. Försök igen.',
  GAME_OVER: 'Partiet är redan slut.',
  NOT_YOUR_TURN: 'Det är motståndarens tur.',
  NO_TILES: 'Lägg minst en bricka på brädet först.',
  NOT_IN_LINE: 'Alla nya brickor måste ligga på samma rad eller i samma kolumn.',
  HAS_GAP: 'Det får inte finnas luckor mellan brickorna.',
  TOO_FEW_TILES: 'Det första ordet måste ha minst två bokstäver.',
  MISSES_CENTER: 'Det första ordet måste täcka stjärnan i mitten.',
  NOT_CONNECTED: 'Ordet måste sitta ihop med brickorna på brädet.',
  SQUARE_OCCUPIED: 'Det ligger redan en bricka på rutan.',
  BAG_TOO_SMALL: 'Det finns för få brickor kvar i påsen för att byta.',
}

export function errorMessage({ code, words }) {
  if (code === 'INVALID_WORDS') {
    return `${list.format(words)} finns inte i ordlistan.`
  }
  return ERRORS[code] ?? 'Något gick fel. Försök igen.'
}

export function moveMessage({ words, bonus, total }) {
  const extra = bonus > 0 ? ` Alla brickor på en gång, ${bonus} extra!` : ''
  return `${list.format(words.map(({ word }) => word))} gav ${total} poäng.${extra}`
}

export const END_REASONS = {
  OUT_OF_TILES: 'Alla brickor är slut.',
  PASSES: 'Partiet slutade efter tre pass i rad.',
}

export const BONUS_LABELS = {
  DL: { short: 'DB', long: 'dubbel bokstav' },
  TL: { short: 'TB', long: 'trippel bokstav' },
  DW: { short: 'DO', long: 'dubbelt ord' },
  TW: { short: 'TO', long: 'trippelt ord' },
}
