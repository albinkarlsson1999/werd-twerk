import { describe, expect, test } from 'vitest';
import { buildWordList, parseAffix } from './hunspell.js';

const affix = parseAffix(`
SET UTF-8
FORBIDDENWORD %
NEEDAFFIX ¤
COMPOUNDBEGIN X
ONLYINCOMPOUND Z

SFX A Y 2
SFX A 0 en [^e]
SFX A 0 n e

SFX E Y 1
SFX E a or a

SFX z N 1
SFX z a o/WXZ a
`);

const dic = (...entries) => [entries.length, ...entries].join('\n');
const build = (base, current = '', excluded = []) =>
  buildWordList({ affix, base: dic(...base), current: dic(...[current].flat()), excluded });

describe('buildWordList', () => {
  test('adds the inflections whose condition matches the end of the word', () => {
    expect(build(['katt/A', 'pojke/A'])).toEqual(['katt', 'katten', 'pojke', 'pojken']);
  });

  test('strips letters before adding a suffix', () => {
    expect(build(['flicka/E'])).toEqual(['flicka', 'flickor']);
  });

  test('sorts the words and removes duplicates', () => {
    expect(build(['ö', 'ost', 'al', 'ost'])).toEqual(['al', 'ost']);
  });

  test('leaves out proper nouns', () => {
    expect(build(['Anna/A', 'Stockholm', 'IKEA', 'sten'])).toEqual(['sten']);
  });

  test('leaves out words that cannot be built with the tiles', () => {
    expect(build(['idé', 'quiz', 'watt', 'e-post', 'co2', 'zon'])).toEqual(['zon']);
  });

  test('leaves out words without vowels, single letters and words longer than the board', () => {
    expect(build(['kg', 'i', 'ab'.repeat(8), 'aba'.repeat(5)])).toEqual(['aba'.repeat(5)]);
  });

  test('leaves out words with three of the same letter in a row', () => {
    expect(build(['femtioetttusen', 'dörregel'])).toEqual(['dörregel']);
  });

  test('leaves out parts that are only used inside compounds', () => {
    expect(build(['flicka/z', 'gatu/Z'])).toEqual(['flicka']);
  });

  test('leaves out forbidden words and their inflections', () => {
    expect(build(['katt/A', 'katt/%A', 'sten'])).toEqual(['sten']);
  });

  test('keeps the inflections, but not the stem, when a word needs an affix', () => {
    expect(build(['katt/¤A'])).toEqual(['katten']);
  });

  test('leaves out entries with flags that do not exist', () => {
    expect(build(['ås/åshyttan', 'katt'])).toEqual(['katt']);
  });

  test('leaves out the excluded words', () => {
    expect(build(['usb', 'katt'], '', ['usb'])).toEqual(['katt']);
  });

  test('only accepts later additions that have an inflection', () => {
    // Uninflected additions are mostly names of lakes and villages in lower case.
    const words = build(['sten'], ['abborrasjön', 'protocol/X', 'apa/E']);

    expect(words).toEqual(['apa', 'apor', 'sten']);
  });

  test('uses forbidden words from the current version', () => {
    expect(build(['tilllåta', 'sten'], ['tilllåta/%'])).toEqual(['sten']);
  });
});
