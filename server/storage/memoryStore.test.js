import { createMemoryStore } from './memoryStore.js';
import { testStore } from './storeContract.js';

testStore('memory store', createMemoryStore);
