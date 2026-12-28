import { createApp } from './api/app.js';
import { loadDictionary } from './dictionary/dictionary.js';
import { createPool } from './storage/database.js';
import { createMysqlStore } from './storage/mysqlStore.js';

const port = process.env.PORT || 3000;
const pool = createPool();

try {
  await pool.query('SELECT 1 FROM games LIMIT 1');
} catch (error) {
  throw new Error(
    'Could not read the database. Start it with "docker compose up -d --wait" and run "npm run migrate".',
    { cause: error },
  );
}

const app = createApp({ store: createMysqlStore(pool), isValidWord: await loadDictionary() });

app.listen(port, (error) => {
  if (error) throw error;
  console.log(`Server listening on http://localhost:${port}`);
});
