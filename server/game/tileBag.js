import { randomInt } from 'node:crypto';

export const BLANK = '_';

// How many of each tile the bag holds, and what each tile is worth.
export const TILES = {
  A: { count: 8, points: 1 },
  B: { count: 2, points: 4 },
  C: { count: 1, points: 8 },
  D: { count: 5, points: 2 },
  E: { count: 8, points: 1 },
  F: { count: 2, points: 4 },
  G: { count: 3, points: 2 },
  H: { count: 2, points: 3 },
  I: { count: 5, points: 1 },
  J: { count: 1, points: 7 },
  K: { count: 3, points: 3 },
  L: { count: 5, points: 1 },
  M: { count: 3, points: 3 },
  N: { count: 7, points: 1 },
  O: { count: 5, points: 2 },
  P: { count: 2, points: 4 },
  R: { count: 8, points: 1 },
  S: { count: 7, points: 1 },
  T: { count: 7, points: 1 },
  U: { count: 3, points: 3 },
  V: { count: 2, points: 4 },
  X: { count: 1, points: 9 },
  Y: { count: 1, points: 7 },
  Z: { count: 1, points: 10 },
  Å: { count: 2, points: 4 },
  Ä: { count: 2, points: 4 },
  Ö: { count: 2, points: 4 },
  [BLANK]: { count: 2, points: 0 },
};

// Fisher-Yates shuffle. random(max) must return an integer from 0 up to, but not including, max.
function shuffle(tiles, random) {
  const shuffled = [...tiles];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export const secureRandom = (max) => randomInt(max);

export function createTileBag(random = secureRandom) {
  const tiles = Object.entries(TILES).flatMap(([letter, { count }]) =>
    Array(count).fill(letter),
  );
  return shuffle(tiles, random);
}

// Returns new arrays instead of changing the bag. Draws fewer tiles if the bag runs out.
export function drawTiles(bag, count) {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`Invalid tile count: ${count}`);
  }
  return { drawn: bag.slice(0, count), remaining: bag.slice(count) };
}

// Draws first and returns the old tiles afterwards, so a player cannot get the same tiles back.
export function exchangeTiles(bag, returned, random = secureRandom) {
  if (bag.length < returned.length) throw new RangeError('Not enough tiles in the bag');

  const { drawn, remaining } = drawTiles(bag, returned.length);
  return { drawn, remaining: shuffle([...remaining, ...returned], random) };
}
