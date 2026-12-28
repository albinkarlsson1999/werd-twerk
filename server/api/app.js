import express from 'express';
import { MOVE_ERROR, createGame, previewTiles } from '../game/game.js';
import { securityHeaders, serveClient } from './client.js';
import { createGameView } from './gameView.js';
import { createLimiters } from './limits.js';
import { parseMove, parseTiles } from './moves.js';
import { rules } from './rules.js';
import { createToken, hashToken } from './tokens.js';

const sendError = (res, status, code, details = {}) =>
  res.status(status).json({ error: { code, ...details } });

// The request was fine, but the game is not in a state where the move can be made.
const CONFLICTS = [MOVE_ERROR.NOT_YOUR_TURN, MOVE_ERROR.GAME_OVER];

// trustedProxies is how many proxies there are in front of the server. It decides which address
// counts as the visitor's. clientDirectory is the built client, if this server should serve it.
export function createApp({
  store,
  isValidWord,
  newGame = createGame,
  limits,
  trustedProxies = 0,
  clientDirectory,
}) {
  const app = express();
  const { limitNewGames, limitRequests } = createLimiters(limits);
  app.disable('x-powered-by');
  app.set('trust proxy', trustedProxies);
  app.use(securityHeaders);
  app.use('/api', limitRequests);
  app.use(express.json({ limit: '10kb' }));
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/rules', (req, res) => {
    res.json(rules);
  });

  app.post('/api/games', limitNewGames, async (req, res) => {
    const token = createToken();
    const inviteCode = createToken();
    await store.create({
      game: newGame(),
      tokenHash: hashToken(token),
      inviteHash: hashToken(inviteCode),
    });
    res.status(201).json({ token, inviteCode });
  });

  app.post('/api/games/join', async (req, res) => {
    const inviteCode = req.body?.inviteCode;
    if (typeof inviteCode !== 'string') return sendError(res, 400, 'INVALID_REQUEST');

    const token = createToken();
    const joined = await store.join({
      inviteHash: hashToken(inviteCode),
      tokenHash: hashToken(token),
    });
    if (!joined) return sendError(res, 404, 'INVITE_NOT_FOUND');
    res.json({ token });
  });

  app.get('/api/games/:token', async (req, res) => {
    const found = await store.findByToken(hashToken(req.params.token));
    if (!found) return sendError(res, 404, 'GAME_NOT_FOUND');
    res.json(createGameView(found));
  });

  app.post('/api/games/:token/moves', async (req, res) => {
    const makeMove = parseMove(req.body, isValidWord);
    if (!makeMove) return sendError(res, 400, 'INVALID_REQUEST');

    const found = await store.findByToken(hashToken(req.params.token));
    if (!found) return sendError(res, 404, 'GAME_NOT_FOUND');

    const { ok, game, move = null, reason, words } = makeMove(found.game, found.player);
    if (!ok) return sendError(res, CONFLICTS.includes(reason) ? 409 : 422, reason, { words });

    const saved = await store.save({ id: found.id, game, version: found.version });
    if (!saved) return sendError(res, 409, 'GAME_CHANGED');
    res.json({ move, game: createGameView({ ...found, game }) });
  });

  // Tiles that cannot be played are normal while a word is being laid, so that is not an error.
  app.post('/api/games/:token/preview', async (req, res) => {
    const tiles = parseTiles(req.body);
    if (!tiles) return sendError(res, 400, 'INVALID_REQUEST');

    const found = await store.findByToken(hashToken(req.params.token));
    if (!found) return sendError(res, 404, 'GAME_NOT_FOUND');

    const { move } = previewTiles(found.game, found.player, tiles);
    res.json({ total: move?.total ?? null });
  });

  if (clientDirectory) app.use(serveClient(clientDirectory));

  app.use((req, res) => sendError(res, 404, 'NOT_FOUND'));

  // Express recognises error handlers by their four parameters.
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.status >= 400 && error.status < 500) {
      return sendError(res, error.status, 'INVALID_REQUEST');
    }
    console.error(error);
    sendError(res, 500, 'INTERNAL_ERROR');
  });

  return app;
}
