import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createApp } from './api/app.js';
import { loadDictionary } from './dictionary/dictionary.js';
import { createPool } from './storage/database.js';
import { createMysqlStore } from './storage/mysqlStore.js';

const port = process.env.PORT || 3000;
const trustedProxies = Number(process.env.TRUSTED_PROXIES || 0);
if (!Number.isInteger(trustedProxies) || trustedProxies < 0) {
  throw new Error('TRUSTED_PROXIES must be the number of proxies in front of the server.');
}
// Exists after "npm run build" in client/. During development, Vite serves the client instead.
const clientDirectory = fileURLToPath(new URL('../client/dist', import.meta.url));
const pool = createPool();

try {
  await pool.query('SELECT 1 FROM games LIMIT 1');
} catch (error) {
  throw new Error(
    'Could not read the database. Start it with "docker compose up -d --wait" and run "npm run migrate".',
    { cause: error },
  );
}

const app = createApp({
  store: createMysqlStore(pool),
  isValidWord: await loadDictionary(),
  trustedProxies,
  clientDirectory: existsSync(clientDirectory) ? clientDirectory : undefined,
});

app.listen(port, (error) => {
  if (error) throw error;
  console.log(`Server listening on http://localhost:${port}`);
});
