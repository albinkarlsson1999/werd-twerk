export const RACK_SIZE = 7;

// Returns a new rack without the given tiles, or null if the rack does not have them all.
export function removeFromRack(rack, tiles) {
  const remaining = [...rack];
  for (const tile of tiles) {
    const index = remaining.indexOf(tile);
    if (index === -1) return null;
    remaining.splice(index, 1);
  }
  return remaining;
}
