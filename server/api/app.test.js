import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { createGame } from '../game/game.js';
import { createMemoryStore } from '../storage/memoryStore.js';
import { createApp } from './app.js';

const tile = (row, col, letter, isBlank = false) => ({ row, col, letter, isBlank });
const os = [tile(7, 7, 'O'), tile(7, 8, 'S')];

// Player 0 starts and both racks are known.
const knownGame = () => ({
  ...createGame(),
  currentPlayer: 0,
  players: [
    { rack: [...'OSKATTX'], score: 0 },
    { rack: [...'ENADERJ'], score: 0 },
  ],
});

let server;
let store;
let url;

beforeEach(async () => {
  store = createMemoryStore();
  const app = createApp({
    store,
    isValidWord: (word) => word !== 'SO',
    newGame: knownGame,
  });
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  url = `http://127.0.0.1:${server.address().port}/api`;
});
afterEach(() => new Promise((resolve) => server.close(resolve)));

async function request(method, path, body) {
  const response = await fetch(url + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json(), headers: response.headers };
}
const post = (path, body) => request('POST', path, body);
const get = (path) => request('GET', path);

async function startGame() {
  const { body: created } = await post('/games');
  const { body: joined } = await post('/games/join', { inviteCode: created.inviteCode });
  return [created.token, joined.token];
}
const move = (token, body) => post(`/games/${token}/moves`, body);

test('GET /health answers ok', async () => {
  expect(await get('/health')).toMatchObject({ status: 200, body: { status: 'ok' } });
});

test('GET /rules describes the board and the tiles, including Å, Ä and Ö', async () => {
  const { status, body } = await get('/rules');

  expect(status).toBe(200);
  expect(body.bonuses).toHaveLength(15);
  expect(body.bonuses[0][2]).toBe('TW');
  expect(body.bonuses[7][7]).toBeNull();
  expect(body.points).toMatchObject({ A: 1, Å: 4, Ä: 4, Ö: 4, _: 0 });
  expect(body).toMatchObject({ rackSize: 7, blank: '_' });
});

describe('starting a game', () => {
  test('gives the two players different secret tokens', async () => {
    const [first, second] = await startGame();

    expect(first).toMatch(/^[\w-]{43}$/);
    expect(second).toMatch(/^[\w-]{43}$/);
    expect(first).not.toBe(second);
  });

  test('shows whether the opponent has joined', async () => {
    const { status, body } = await post('/games');
    expect(status).toBe(201);
    expect((await get(`/games/${body.token}`)).body.opponent.joined).toBe(false);

    await post('/games/join', { inviteCode: body.inviteCode });
    expect((await get(`/games/${body.token}`)).body.opponent.joined).toBe(true);
  });

  test('an invite code only works once', async () => {
    const { body } = await post('/games');
    const attempts = await Promise.all([
      post('/games/join', { inviteCode: body.inviteCode }),
      post('/games/join', { inviteCode: body.inviteCode }),
    ]);

    expect(attempts.map(({ status }) => status).sort()).toEqual([200, 404]);
  });

  test.each([undefined, {}, { inviteCode: 5 }, { inviteCode: 'wrong' }])(
    'rejects the invite %j',
    async (body) => {
      expect((await post('/games/join', body)).status).toBeGreaterThanOrEqual(400);
      expect((await post('/games/join', body)).status).toBeLessThan(500);
    },
  );
});

describe('reading a game', () => {
  test('shows your own rack but only the size of the opponent\'s', async () => {
    const [first, second] = await startGame();
    const { body, headers } = await get(`/games/${first}`);

    expect(body).toMatchObject({
      status: 'active',
      yourTurn: true,
      you: { score: 0, rack: [...'OSKATTX'] },
      opponent: { score: 0, tileCount: 7, joined: true },
      bagCount: 86,
      result: null,
    });
    expect(body.opponent).not.toHaveProperty('rack');
    expect(body).not.toHaveProperty('bag');
    expect(headers.get('cache-control')).toBe('no-store');
    expect((await get(`/games/${second}`)).body).toMatchObject({
      yourTurn: false,
      you: { rack: [...'ENADERJ'] },
    });
  });

  test('answers 404 for an unknown token', async () => {
    expect(await get('/games/unknown')).toMatchObject({
      status: 404,
      body: { error: { code: 'GAME_NOT_FOUND' } },
    });
  });
});

describe('making moves', () => {
  test('plays a word and shows it to the opponent', async () => {
    const [first, second] = await startGame();
    const { status, body } = await move(first, { type: 'play', tiles: os });

    // O2 + S1
    expect(status).toBe(200);
    expect(body.move).toEqual({ words: [{ word: 'OS', points: 3 }], bonus: 0, total: 3 });
    expect(body.game).toMatchObject({ yourTurn: false, you: { score: 3 }, bagCount: 84 });

    const { body: view } = await get(`/games/${second}`);
    expect(view.yourTurn).toBe(true);
    expect(view.opponent.score).toBe(3);
    expect(view.board[7][7]).toEqual({ letter: 'O', isBlank: false });
  });

  test('exchanges tiles', async () => {
    const [first] = await startGame();
    const { status, body } = await move(first, { type: 'exchange', letters: ['X'] });

    expect(status).toBe(200);
    expect(body.game.you.rack).toHaveLength(7);
    expect(body.game.yourTurn).toBe(false);
  });

  test('ends after three passes and shows the result from both sides', async () => {
    const [first, second] = await startGame();
    await move(first, { type: 'pass' });
    await move(second, { type: 'pass' });
    const { body } = await move(first, { type: 'pass' });

    expect(body.game).toMatchObject({ status: 'finished', endReason: 'PASSES', yourTurn: false });
    // The first rack is worth 18 points and the second 14.
    expect(body.game.result).toBe('lost');
    expect((await get(`/games/${second}`)).body.result).toBe('won');
  });

  test('a player can resign on the opponent\'s turn', async () => {
    const [, second] = await startGame();

    expect((await move(second, { type: 'resign' })).body.game.result).toBe('lost');
  });

  test('explains which words are invalid and leaves the game as it was', async () => {
    const [first] = await startGame();
    const tiles = [tile(7, 7, 'S'), tile(7, 8, 'O')];

    expect(await move(first, { type: 'play', tiles })).toMatchObject({
      status: 422,
      body: { error: { code: 'INVALID_WORDS', words: ['SO'] } },
    });
    expect((await get(`/games/${first}`)).body.yourTurn).toBe(true);
  });

  test('answers 409 when it is not your turn', async () => {
    const [, second] = await startGame();

    expect(await move(second, { type: 'pass' })).toMatchObject({
      status: 409,
      body: { error: { code: 'NOT_YOUR_TURN' } },
    });
  });

  test('only one of two simultaneous moves is saved', async () => {
    const [first] = await startGame();
    const results = await Promise.all([
      move(first, { type: 'play', tiles: os }),
      move(first, { type: 'play', tiles: os }),
    ]);

    expect(results.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect((await get(`/games/${first}`)).body.you.score).toBe(3);
  });

  test.each([
    [undefined],
    [{}],
    [{ type: 'cheat' }],
    [{ type: 'toString' }],
    [{ type: 'play' }],
    [{ type: 'play', tiles: 'OS' }],
    [{ type: 'play', tiles: [null] }],
    [{ type: 'play', tiles: [{ row: '7', col: 7, letter: 'O', isBlank: false }] }],
    [{ type: 'play', tiles: [{ row: 7, col: 7, letter: 'O' }] }],
    [{ type: 'play', tiles: Array(8).fill(os[0]) }],
    [{ type: 'exchange', letters: 'X' }],
    [{ type: 'exchange', letters: [1] }],
    ['{not json'],
  ])('answers 400 for the malformed move %j', async (body) => {
    const [first] = await startGame();

    expect(await move(first, body)).toMatchObject({
      status: 400,
      body: { error: { code: 'INVALID_REQUEST' } },
    });
  });
});

describe('previewing points', () => {
  const preview = (token, body) => post(`/games/${token}/preview`, body);

  test('answers with the points and leaves the game as it was', async () => {
    const [first] = await startGame();
    const before = (await get(`/games/${first}`)).body;

    expect(await preview(first, { tiles: os })).toMatchObject({ status: 200, body: { total: 3 } });
    expect((await get(`/games/${first}`)).body).toEqual(before);
  });

  test('has no points for tiles that cannot be played there', async () => {
    const [first] = await startGame();

    expect(await preview(first, { tiles: [os[0]] })).toMatchObject({
      status: 200,
      body: { total: null },
    });
  });

  test('does not tell whether the word is in the dictionary', async () => {
    const [first] = await startGame();
    const { body } = await preview(first, { tiles: [tile(7, 7, 'S'), tile(7, 8, 'O')] });

    expect(body).toEqual({ total: 3 });
  });

  test('rejects malformed tiles and unknown games', async () => {
    const [first] = await startGame();

    expect((await preview(first, undefined)).status).toBe(400);
    expect((await preview(first, { tiles: 'OS' })).status).toBe(400);
    expect((await preview(first, { tiles: Array(8).fill(os[0]) })).status).toBe(400);
    expect((await preview('unknown', { tiles: os })).status).toBe(404);
  });
});

describe('errors', () => {
  test('answers 404 with JSON for unknown addresses', async () => {
    expect(await get('/nothing')).toMatchObject({
      status: 404,
      body: { error: { code: 'NOT_FOUND' } },
    });
  });

  test('does not reveal details about unexpected errors', async () => {
    store.findByToken = async () => {
      throw new Error('secret detail');
    };
    const { status, body } = await get('/games/whatever');

    expect(status).toBe(500);
    expect(body).toEqual({ error: { code: 'INTERNAL_ERROR' } });
  });
});
