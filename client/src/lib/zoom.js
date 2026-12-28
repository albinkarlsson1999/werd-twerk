export const MAX_ZOOM = 3

// Snaps to 1, so it is easy to get back to the whole board.
export const clampZoom = (zoom) => (zoom < 1.05 ? 1 : Math.min(MAX_ZOOM, zoom))

// The new scroll position when what was at "from" should end up at "to" after scaling.
export const zoomAround = (scroll, from, to, scale) => (scroll + from) * scale - to
