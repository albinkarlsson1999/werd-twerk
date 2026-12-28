import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { loadDictionary } from './dictionary.js';

let directory;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'werd-twerk-'));
});
afterAll(() => rm(directory, { recursive: true }));

test('accepts words in the list, whatever case they are written in', async () => {
  const file = join(directory, 'words.txt');
  await writeFile(file, 'katt\nönska\n');
  const isValidWord = await loadDictionary(file);

  expect(isValidWord('katt')).toBe(true);
  expect(isValidWord('KATT')).toBe(true);
  expect(isValidWord('ÖNSKA')).toBe(true);
  expect(isValidWord('hund')).toBe(false);
  expect(isValidWord('')).toBe(false);
});

test('explains how to build the list when it is missing', async () => {
  await expect(loadDictionary(join(directory, 'missing.txt'))).rejects.toThrow('npm run build:words');
});
