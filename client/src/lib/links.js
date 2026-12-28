// Finds a link to a game or an invite in pasted text. Only the part after # is used, so the
// player always stays on this site.
export function findRoute(text) {
  return text.match(/#\/(parti|bjud-in)\/[\w-]{43}(?![\w-])/)?.[0] ?? null
}
