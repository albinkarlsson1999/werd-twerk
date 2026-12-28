import { afterAll, beforeAll, expect, test } from 'vitest';
import { hashToken } from '../api/tokens.js';
import { createGame } from '../game/game.js';
import { createPool } from './database.js';
import { migrate } from './migrate.js';
import { createMysqlStore } from './mysqlStore.js';
import { testStore } from './storeContract.js';

// The tests empty the tables, so they always use the separate test database.
const TEST_DATABASE = 'werd_twerk_test';
let pool;

beforeAll(async () => {
  pool = createPool({ ...process.env, DB_NAME: TEST_DATABASE });
  await pool.query('DROP TABLE IF EXISTS players, games, schema_migrations');
  await migrate(pool);
});
afterAll(() => pool.end());

testStore('MySQL store', async () => {
  await pool.query('DELETE FROM games');
  return createMysqlStore(pool);
});

test('running the migrations again changes nothing', async () => {
  expect(await migrate(pool)).toEqual([]);
});

test('saves nothing when creating a game fails halfway', async () => {
  await pool.query('DELETE FROM games');
  const store = createMysqlStore(pool);
  const tokenHash = hashToken('same');
  await store.create({ game: createGame(), tokenHash, inviteHash: hashToken('a') });

  await expect(
    store.create({ game: createGame(), tokenHash, inviteHash: hashToken('b') }),
  ).rejects.toThrow();
  const [[{ count }]] = await pool.query('SELECT COUNT(*) AS count FROM games');
  expect(count).toBe(1);
});
