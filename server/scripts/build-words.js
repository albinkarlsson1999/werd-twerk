// Downloads the Swedish dictionary and expands it to a flat word list in server/data/.
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { WORDS_FILE } from '../dictionary/dictionary.js';
import { EXCLUDED_WORDS } from '../dictionary/excluded.js';
import { buildWordList, parseAffix } from '../dictionary/hunspell.js';

const SOURCE = 'https://raw.githubusercontent.com/yeager/hunspell-sv';
// The first commit is the original SFOL dictionary, before place names were added in lower case.
const BASE_COMMIT = '91e1df6e746c09347b9f9b2622ed99850e88e3dd';
const CURRENT_COMMIT = 'be3019cda05ae52822f6554e6e368cfb09979147';

const FILES = {
  affix: {
    path: `${CURRENT_COMMIT}/sv_SE.aff`,
    sha256: '745c872118e5e6500f631c0945816dcc6898d4169d37787c955ed16b20987fb7',
  },
  base: {
    path: `${BASE_COMMIT}/sv_SE.dic`,
    sha256: 'ac1647281612245b71c745c3116a8be20b9fa2d9c068c355acd5c2c8be378b9c',
  },
  current: {
    path: `${CURRENT_COMMIT}/sv_SE.dic`,
    sha256: 'c360c01f3987126343a9722fb29335ce6e8e742e0fa8d9bd2b96d0bdc5b2fa07',
  },
};

async function download({ path, sha256 }) {
  const response = await fetch(`${SOURCE}/${path}`, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`Could not download ${path}: HTTP ${response.status}`);

  const content = Buffer.from(await response.arrayBuffer());
  const actual = createHash('sha256').update(content).digest('hex');
  if (actual !== sha256) throw new Error(`Unexpected content in ${path}: ${actual}`);
  return content.toString('utf8');
}

const [affix, base, current] = await Promise.all(
  [FILES.affix, FILES.base, FILES.current].map(download),
);
const words = buildWordList({
  affix: parseAffix(affix),
  base,
  current,
  excluded: EXCLUDED_WORDS,
});

await mkdir(dirname(WORDS_FILE), { recursive: true });
await writeFile(WORDS_FILE, `${words.join('\n')}\n`);
console.log(`Wrote ${words.length} words to ${WORDS_FILE}`);
