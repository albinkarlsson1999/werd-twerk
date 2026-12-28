import { readFile, readdir } from 'node:fs/promises';

const MIGRATIONS = new URL('../migrations/', import.meta.url);

// Runs the migration files that have not been run before, in order. Returns their names.
export async function migrate(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name VARCHAR(255) PRIMARY KEY,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  const [rows] = await pool.query('SELECT name FROM schema_migrations');
  const applied = new Set(rows.map(({ name }) => name));
  const files = (await readdir(MIGRATIONS)).filter((name) => name.endsWith('.sql')).sort();
  const pending = files.filter((name) => !applied.has(name));

  for (const name of pending) {
    const sql = await readFile(new URL(name, MIGRATIONS), 'utf8');
    // MySQL runs one statement at a time. Every statement in the files ends with ";" at a line end.
    for (const statement of sql.split(/;\s*$/m)) {
      if (statement.trim()) await pool.query(statement);
    }
    await pool.query('INSERT INTO schema_migrations (name) VALUES (?)', [name]);
  }
  return pending;
}
