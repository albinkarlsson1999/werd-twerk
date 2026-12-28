import { createApp } from './api/app.js';
import { loadDictionary } from './dictionary/dictionary.js';
import { createMemoryStore } from './storage/memoryStore.js';

const port = process.env.PORT || 3000;
const app = createApp({ store: createMemoryStore(), isValidWord: await loadDictionary() });

app.listen(port, (error) => {
  if (error) throw error;
  console.log(`Server listening on http://localhost:${port}`);
});
