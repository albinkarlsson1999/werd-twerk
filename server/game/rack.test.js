import { describe, expect, test } from 'vitest';
import { RACK_SIZE, removeFromRack } from './rack.js';
import { exchangeTiles } from './tileBag.js';

test('a rack holds seven tiles', () => {
  expect(RACK_SIZE).toBe(7);
});

describe('removeFromRack', () => {
  test('removes one tile for each letter and keeps duplicates', () => {
    expect(removeFromRack(['A', 'B', 'A', '_'], ['A', '_'])).toEqual(['B', 'A']);
  });

  test('returns null when a tile is missing', () => {
    expect(removeFromRack(['A', 'B'], ['C'])).toBeNull();
    expect(removeFromRack(['A', 'B'], ['A', 'A'])).toBeNull();
  });

  test('does not change the original rack', () => {
    const rack = ['A', 'B'];
    removeFromRack(rack, ['A']);

    expect(rack).toEqual(['A', 'B']);
  });
});

describe('exchangeTiles', () => {
  test('draws as many tiles as were returned and keeps the bag the same size', () => {
    const { drawn, remaining } = exchangeTiles(['A', 'B', 'C'], ['X', 'Y']);

    expect(drawn).toEqual(['A', 'B']);
    expect([...remaining].sort()).toEqual(['C', 'X', 'Y']);
  });

  test('never gives back the tiles that were just returned', () => {
    expect(exchangeTiles(['A', 'B'], ['X', 'Y']).drawn).toEqual(['A', 'B']);
  });

  test('throws when the bag has too few tiles', () => {
    expect(() => exchangeTiles(['A'], ['X', 'Y'])).toThrow(RangeError);
  });
});
