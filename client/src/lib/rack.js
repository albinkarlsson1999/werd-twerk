let nextId = 1

// Matches the player's own order with the rack from the server: tiles that are left keep
// their place and their id, and new tiles are added last.
export function syncRack(current, letters) {
  const unmatched = [...letters]
  const kept = current.filter(({ letter }) => {
    const index = unmatched.indexOf(letter)
    if (index === -1) return false
    unmatched.splice(index, 1)
    return true
  })
  return [...kept, ...unmatched.map((letter) => ({ id: nextId++, letter }))]
}

// Moves a tile to the place where another tile is.
export function moveTile(tiles, id, targetId) {
  const from = tiles.findIndex((tile) => tile.id === id)
  const to = tiles.findIndex((tile) => tile.id === targetId)
  if (from === -1 || to === -1) return tiles
  const moved = tiles.filter((tile) => tile.id !== id)
  moved.splice(to, 0, tiles[from])
  return moved
}

export function shuffle(tiles) {
  const shuffled = [...tiles]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tile = shuffled[i]
    shuffled[i] = shuffled[j]
    shuffled[j] = tile
  }
  return shuffled
}
