import { createPool } from '../storage/database.js';
import { migrate } from '../storage/migrate.js';

const pool = createPool();
try {
  const applied = await migrate(pool);
  console.log(applied.length > 0 ? `Applied ${applied.join(', ')}` : 'The database is up to date');
} finally {
  await pool.end();
}
