// Keeps games in memory, so they disappear when the server stops. Tokens and codes arrive hashed.
export function createMemoryStore() {
  const games = new Map();
  let nextId = 1;

  const find = (matches) => [...games.values()].find(matches);

  return {
    async create({ game, tokenHash, inviteHash }) {
      const id = nextId++;
      games.set(id, { id, game, version: 1, tokenHashes: [tokenHash, null], inviteHash });
    },

    // Uses up the invite. Returns false if the code is unknown or already used.
    async join({ inviteHash, tokenHash }) {
      const entry = find((candidate) => candidate.inviteHash === inviteHash);
      if (!entry) return false;
      entry.inviteHash = null;
      entry.tokenHashes[1] = tokenHash;
      return true;
    },

    async findByToken(tokenHash) {
      const entry = find(({ tokenHashes }) => tokenHashes.includes(tokenHash));
      if (!entry) return null;
      return {
        id: entry.id,
        game: entry.game,
        version: entry.version,
        player: entry.tokenHashes.indexOf(tokenHash),
        opponentJoined: entry.tokenHashes.every(Boolean),
      };
    },

    // Only saves if nobody else has saved since the game was read. Returns whether it was saved.
    async save({ id, game, version }) {
      const entry = games.get(id);
      if (!entry || entry.version !== version) return false;
      entry.game = game;
      entry.version += 1;
      return true;
    },
  };
}
