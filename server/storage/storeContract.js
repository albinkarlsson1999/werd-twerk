import { beforeEach, describe, expect, test } from 'vitest';
import { hashToken } from '../api/tokens.js';
import { createGame, pass, resign } from '../game/game.js';

// Every kind of storage must pass these tests. createStore returns a store to test.
export function testStore(name, createStore) {
  describe(name, () => {
    const tokenHash = hashToken('first');
    const inviteHash = hashToken('invite');
    const secondHash = hashToken('second');
    let store;
    let game;

    beforeEach(async () => {
      store = await createStore();
      game = createGame();
      await store.create({ game, tokenHash, inviteHash });
    });

    test('gives back the same game that was saved', async () => {
      expect(await store.findByToken(tokenHash)).toEqual({
        id: expect.any(Number),
        game,
        version: 1,
        player: 0,
        opponentJoined: false,
      });
    });

    test('finds nothing for an unknown token', async () => {
      expect(await store.findByToken(hashToken('unknown'))).toBeNull();
    });

    test('lets a second player join', async () => {
      expect(await store.join({ inviteHash, tokenHash: secondHash })).toBe(true);

      expect(await store.findByToken(secondHash)).toMatchObject({
        game,
        player: 1,
        opponentJoined: true,
      });
      expect(await store.findByToken(tokenHash)).toMatchObject({ player: 0, opponentJoined: true });
    });

    test('an invite can only be used once, even at the same time', async () => {
      const results = await Promise.all([
        store.join({ inviteHash, tokenHash: secondHash }),
        store.join({ inviteHash, tokenHash: hashToken('third') }),
      ]);

      expect(results.sort()).toEqual([false, true]);
      expect(await store.join({ inviteHash: hashToken('wrong'), tokenHash: secondHash })).toBe(
        false,
      );
    });

    test('saves every part of a changed game', async () => {
      const { id, version } = await store.findByToken(tokenHash);
      const board = structuredClone(game.board);
      board[7][7] = { letter: 'Ö', isBlank: true };
      const changed = {
        ...pass(game, game.currentPlayer).game,
        board,
        bag: ['Å', '_'],
        players: [
          { rack: ['Ä'], score: -3 },
          { rack: [], score: 412 },
        ],
      };

      expect(await store.save({ id, version, game: changed })).toBe(true);
      expect(await store.findByToken(tokenHash)).toMatchObject({ game: changed, version: 2 });
    });

    test('saves the result of a finished game', async () => {
      const { id, version } = await store.findByToken(tokenHash);
      const finished = resign(game, 1).game;
      await store.save({ id, version, game: finished });

      expect((await store.findByToken(tokenHash)).game).toEqual(finished);
    });

    test('only one of two simultaneous changes is saved', async () => {
      const { id, version } = await store.findByToken(tokenHash);
      const first = resign(game, 0).game;
      const second = resign(game, 1).game;
      const results = await Promise.all([
        store.save({ id, version, game: first }),
        store.save({ id, version, game: second }),
      ]);

      expect([...results].sort()).toEqual([false, true]);
      const found = await store.findByToken(tokenHash);
      expect(found.version).toBe(2);
      expect(found.game).toEqual(results[0] ? first : second);
    });

    test('keeps games apart', async () => {
      const otherHash = hashToken('other');
      const otherGame = createGame();
      await store.create({ game: otherGame, tokenHash: otherHash, inviteHash: hashToken('i2') });
      const { id, version } = await store.findByToken(tokenHash);
      await store.save({ id, version, game: resign(game, 0).game });

      expect((await store.findByToken(otherHash)).game).toEqual(otherGame);
    });
  });
}
