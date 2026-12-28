// Remembers this browser's games, because the secret link is the only way back to them.
const KEY = 'werd-twerk-games'

export function getSavedGames() {
  try {
    const games = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(games) ? games : []
  } catch {
    return []
  }
}

function write(games) {
  try {
    localStorage.setItem(KEY, JSON.stringify(games))
  } catch {
    // Storage can be blocked or full. The game still works through its link.
  }
}

export function saveGame(game) {
  const others = getSavedGames().filter(({ token }) => token !== game.token)
  write([{ savedAt: Date.now(), ...game }, ...others])
}

export function forgetGame(token) {
  write(getSavedGames().filter((game) => game.token !== token))
}
