import { describe, expect, test } from 'vitest';
import { BLANK, TILES, createTileBag, drawTiles } from './tileBag.js';

const countTiles = (tiles) => {
  const counts = {};
  for (const tile of tiles) counts[tile] = (counts[tile] ?? 0) + 1;
  return counts;
};

describe('createTileBag', () => {
  test('contains 100 tiles, two of them blank', () => {
    const bag = createTileBag();

    expect(bag).toHaveLength(100);
    expect(bag.filter((tile) => tile === BLANK)).toHaveLength(2);
  });

  test('contains the right number of every letter', () => {
    const expected = Object.fromEntries(
      Object.entries(TILES).map(([letter, { count }]) => [letter, count]),
    );

    expect(countTiles(createTileBag())).toEqual(expected);
  });

  test('includes Å, Ä and Ö', () => {
    expect(createTileBag()).toEqual(expect.arrayContaining(['Å', 'Ä', 'Ö']));
  });

  test('uses the random function to decide the order', () => {
    const alwaysFirst = () => 0;
    const alwaysLast = (max) => max - 1;

    expect(createTileBag(alwaysFirst)).toEqual(createTileBag(alwaysFirst));
    expect(createTileBag(alwaysFirst)).not.toEqual(createTileBag(alwaysLast));
  });
});

describe('drawTiles', () => {
  test('draws the requested number of tiles and leaves the rest', () => {
    const { drawn, remaining } = drawTiles(['A', 'B', 'C', 'D'], 3);

    expect(drawn).toEqual(['A', 'B', 'C']);
    expect(remaining).toEqual(['D']);
  });

  test('does not change the original bag', () => {
    const bag = ['A', 'B', 'C'];
    drawTiles(bag, 2);

    expect(bag).toEqual(['A', 'B', 'C']);
  });

  test('draws what is left when the bag has too few tiles', () => {
    expect(drawTiles(['A', 'B'], 7)).toEqual({ drawn: ['A', 'B'], remaining: [] });
  });

  test('draws nothing from an empty bag', () => {
    expect(drawTiles([], 7)).toEqual({ drawn: [], remaining: [] });
  });

  test.each([-1, 1.5, NaN, undefined])('rejects %s as a count', (count) => {
    expect(() => drawTiles(['A', 'B'], count)).toThrow(RangeError);
  });
});

test('blank tiles are worth zero points and letters at least one', () => {
  for (const [letter, { points }] of Object.entries(TILES)) {
    if (letter === BLANK) expect(points).toBe(0);
    else expect(points).toBeGreaterThanOrEqual(1);
  }
});
