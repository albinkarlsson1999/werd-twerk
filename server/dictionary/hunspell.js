import { BOARD_SIZE } from '../game/board.js';
import { BLANK, TILES } from '../game/tileBag.js';

const LETTERS = Object.keys(TILES)
  .filter((letter) => letter !== BLANK)
  .join('')
  .toLowerCase();
// Capital letters do not match, which is what removes proper nouns.
const PLAYABLE_WORD = new RegExp(`^[${LETTERS}]{2,${BOARD_SIZE}}$`);
// Words without a vowel are abbreviations, such as "kg" and "tv".
const HAS_VOWEL = /[aeiouyåäö]/;
// Swedish never writes the same letter three times in a row.
const TRIPLE_LETTER = /(.)\1\1/;

const SPECIAL_FLAGS = {
  FORBIDDENWORD: 'forbidden',
  NEEDAFFIX: 'needsAffix',
  ONLYINCOMPOUND: 'onlyInCompound',
};
const OTHER_FLAGS = [
  'NOSUGGEST',
  'FORCEUCASE',
  'COMPOUNDPERMITFLAG',
  'COMPOUNDBEGIN',
  'COMPOUNDMIDDLE',
  'COMPOUNDEND',
];

// Reads the parts of a Hunspell .aff file that a word list needs. The Swedish file has no prefixes.
export function parseAffix(text) {
  const affix = { suffixes: new Map(), knownFlags: new Set() };

  for (const line of text.split('\n')) {
    const [type, flag, strip, addition, condition] = line.trim().split(/\s+/);

    if (type === 'SFX') {
      affix.knownFlags.add(flag);
      if (!affix.suffixes.has(flag)) affix.suffixes.set(flag, []);
      if (condition === undefined) continue; // The header line only holds the number of rules.

      const [ending, continuation = ''] = addition.split('/');
      affix.suffixes.get(flag).push({
        strip: strip === '0' ? '' : strip,
        ending: ending === '0' ? '' : ending,
        flags: continuation,
        condition: new RegExp(`${condition}$`, 'u'),
      });
    } else if (type in SPECIAL_FLAGS) {
      affix[SPECIAL_FLAGS[type]] = flag;
      affix.knownFlags.add(flag);
    } else if (OTHER_FLAGS.includes(type)) {
      affix.knownFlags.add(flag);
    } else if (type === 'COMPOUNDRULE' && !/^\d{2,}$/.test(flag)) {
      for (const char of flag.replace(/[*?]/g, '')) affix.knownFlags.add(char);
    }
  }
  return affix;
}

function parseEntries(text, { knownFlags }) {
  return text
    .split('\n')
    .slice(1) // The first line is the number of entries.
    .filter(Boolean)
    .map((line) => {
      const [word, ...rest] = line.split('/');
      return { word, flags: [...rest.join('/')] };
    })
    .filter(({ flags }) => flags.every((flag) => knownFlags.has(flag)));
}

function expand({ word, flags }, affix) {
  if (flags.includes(affix.onlyInCompound)) return [];

  const forms = flags.includes(affix.needsAffix) ? [] : [word];
  for (const flag of flags) {
    for (const rule of affix.suffixes.get(flag) ?? []) {
      if (rule.flags.includes(affix.onlyInCompound)) continue;
      if (!word.endsWith(rule.strip) || !rule.condition.test(word)) continue;
      forms.push(word.slice(0, word.length - rule.strip.length) + rule.ending);
    }
  }
  return forms;
}

const isPlayable = (word) =>
  PLAYABLE_WORD.test(word) && HAS_VOWEL.test(word) && !TRIPLE_LETTER.test(word);

// base is the original SFOL dictionary, current is the latest version with later additions.
export function buildWordList({ affix, base, current, excluded = [] }) {
  const baseEntries = parseEntries(base, affix);
  const currentEntries = parseEntries(current, affix);
  const isForbidden = ({ flags }) => flags.includes(affix.forbidden);
  const hasInflection = ({ flags }) => flags.some((flag) => affix.suffixes.has(flag));

  const words = new Set();
  for (const entry of [...baseEntries, ...currentEntries.filter(hasInflection)]) {
    if (isForbidden(entry)) continue;
    for (const form of expand(entry, affix)) if (isPlayable(form)) words.add(form);
  }
  for (const entry of [...baseEntries, ...currentEntries].filter(isForbidden)) {
    for (const form of expand(entry, affix)) words.delete(form);
  }
  for (const word of excluded) words.delete(word);

  return [...words].sort((a, b) => a.localeCompare(b, 'sv'));
}
