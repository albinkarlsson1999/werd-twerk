import { rateLimit } from 'express-rate-limit';

// Generous enough for several players who share an address. A waiting player asks 20 times a minute.
const DEFAULT_LIMITS = { newGamesPerHour: 20, requestsPerMinute: 300 };

const createLimiter = (windowMs, limit) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({ error: { code: 'TOO_MANY_REQUESTS' } }),
  });

export function createLimiters(limits) {
  const { newGamesPerHour, requestsPerMinute } = { ...DEFAULT_LIMITS, ...limits };
  return {
    limitNewGames: createLimiter(60 * 60 * 1000, newGamesPerHour),
    limitRequests: createLimiter(60 * 1000, requestsPerMinute),
  };
}
