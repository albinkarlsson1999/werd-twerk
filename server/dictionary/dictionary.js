import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export const WORDS_FILE = fileURLToPath(new URL('../data/words.txt', import.meta.url));

// Returns the isValidWord function that the game rules need.
export async function loadDictionary(file = WORDS_FILE) {
  let text;
  try {
    text = await readFile(file, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    throw new Error(`No word list at ${file}. Run "npm run build:words" first.`, { cause: error });
  }

  const words = new Set(text.split('\n').filter(Boolean));
  return (word) => words.has(word.toLowerCase());
}
