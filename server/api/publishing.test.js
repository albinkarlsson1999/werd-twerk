import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { createMemoryStore } from '../storage/memoryStore.js';
import { createApp } from './app.js';

let server;
let directory;

async function start(options = {}) {
  const app = createApp({ store: createMemoryStore(), isValidWord: () => true, ...options });
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  return `http://127.0.0.1:${server.address().port}`;
}

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), 'werd-twerk-'));
  await mkdir(join(directory, 'assets'));
  await writeFile(join(directory, 'index.html'), '<title>Werd Twerk</title>');
  await writeFile(join(directory, 'assets', 'index-abc.js'), 'let a');
});
afterEach(async () => {
  await new Promise((resolve) => server.close(resolve));
  await rm(directory, { recursive: true });
});

describe('the built client', () => {
  test('is served, and the page itself is always checked for a new version', async () => {
    const url = await start({ clientDirectory: directory });
    const page = await fetch(url);

    expect(await page.text()).toContain('Werd Twerk');
    expect(page.headers.get('cache-control')).toBe('no-cache');
    const asset = await fetch(`${url}/assets/index-abc.js`);
    expect(asset.headers.get('cache-control')).toContain('immutable');
  });

  test('does not hide the API or unknown addresses', async () => {
    const url = await start({ clientDirectory: directory });

    expect(await (await fetch(`${url}/api/health`)).json()).toEqual({ status: 'ok' });
    expect((await fetch(`${url}/missing.js`)).status).toBe(404);
    expect((await fetch(`${url}/..%2f..%2f.env`)).status).toBeGreaterThanOrEqual(400);
  });

  test('is optional', async () => {
    expect((await fetch(await start())).status).toBe(404);
  });
});

test('sends security headers', async () => {
  const { headers } = await fetch(`${await start({ clientDirectory: directory })}/`);

  expect(headers.get('content-security-policy')).toContain("default-src 'self'");
  expect(headers.get('x-content-type-options')).toBe('nosniff');
  expect(headers.get('referrer-policy')).toBe('no-referrer');
});

describe('rate limits', () => {
  const createGame = (url, visitor) =>
    fetch(`${url}/api/games`, {
      method: 'POST',
      headers: visitor ? { 'X-Forwarded-For': visitor } : {},
    });

  test('stops a visitor who creates too many games, but not from playing', async () => {
    const url = await start({ limits: { newGamesPerHour: 2 } });
    const { token } = await (await createGame(url)).json();
    expect((await createGame(url)).status).toBe(201);

    const stopped = await createGame(url);
    expect(stopped.status).toBe(429);
    expect(await stopped.json()).toEqual({ error: { code: 'TOO_MANY_REQUESTS' } });
    expect((await fetch(`${url}/api/games/${token}`)).status).toBe(200);
  });

  test('limits all requests to the API', async () => {
    const url = await start({ limits: { requestsPerMinute: 1 } });

    expect((await fetch(`${url}/api/rules`)).status).toBe(200);
    expect((await fetch(`${url}/api/rules`)).status).toBe(429);
  });

  test('counts visitors separately behind a trusted proxy', async () => {
    const url = await start({ limits: { newGamesPerHour: 1 }, trustedProxies: 1 });

    expect((await createGame(url, '203.0.113.1')).status).toBe(201);
    expect((await createGame(url, '203.0.113.2')).status).toBe(201);
    expect((await createGame(url, '203.0.113.1')).status).toBe(429);
  });

  test('cannot be avoided with a made-up address', async () => {
    const url = await start({ limits: { newGamesPerHour: 1 }, trustedProxies: 1 });

    // The proxy adds the real address last. Anything before it comes from the visitor.
    expect((await createGame(url, '1.1.1.1, 203.0.113.1')).status).toBe(201);
    expect((await createGame(url, '2.2.2.2, 203.0.113.1')).status).toBe(429);
  });
});
