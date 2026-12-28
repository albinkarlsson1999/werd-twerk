import { useEffect, useState } from 'react'
import { previewMove } from './api.js'

// Asks the server what the placed tiles would give. Returns null until there is an answer,
// and when the tiles cannot be played where they are.
export function usePreview(token, board, tiles) {
  const [preview, setPreview] = useState({ key: null, total: null })
  // A new answer from the server is a new object even when nothing has changed, so compare the content.
  const key = tiles.length > 0 ? JSON.stringify([tiles, board]) : null

  useEffect(() => {
    if (!key) return
    let cancelled = false
    const [placedTiles] = JSON.parse(key)
    previewMove(token, placedTiles)
      .then(({ total }) => {
        if (!cancelled) setPreview({ key, total })
      })
      .catch(() => {
        // The points are only a help. The word can be played without them.
      })
    return () => {
      cancelled = true
    }
  }, [token, key])

  // Never show points that belong to an earlier placement.
  return preview.key === key ? preview.total : null
}
