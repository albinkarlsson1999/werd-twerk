import { sep } from 'node:path';
import express from 'express';

const SECURITY_HEADERS = {
  // Only our own files may be loaded, and no other site may show the game in a frame.
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

export function securityHeaders(req, res, next) {
  res.set(SECURITY_HEADERS);
  next();
}

// Files in assets/ get a new name when they change, so browsers can keep them for good.
export function serveClient(directory) {
  return express.static(directory, {
    cacheControl: false,
    setHeaders(res, path) {
      const isAsset = path.includes(`${sep}assets${sep}`);
      res.set('Cache-Control', isAsset ? 'public, max-age=31536000, immutable' : 'no-cache');
    },
  });
}
