import { useEffect, useRef, useState } from 'react'

// A shorter movement than this counts as a click.
const THRESHOLD = 6
// Lifts the tile above the finger, so it can be seen.
const TOUCH_LIFT = 44
// How close to the edge a tile must be held, and for how long, before a zoomed board scrolls.
// The wait keeps the board still when a tile is only passing the edge on its way in.
const EDGE = 32
const EDGE_DELAY = 350
const SCROLL_SPEED = 7

function findTarget({ x, y }) {
  const element = document.elementFromPoint(x, y)
  const square = element?.closest('[data-square]')
  if (square) {
    const [row, col] = square.dataset.square.split(',').map(Number)
    return { type: 'square', key: square.dataset.square, row, col }
  }
  const rackTile = element?.closest('[data-rack-id]')
  if (rackTile) return { type: 'rack', key: null, id: Number(rackTile.dataset.rackId) }
  return { type: 'outside', key: null }
}

// The zoomed board and which way it should scroll, or null when the tile is not near an edge.
function findEdge({ x, y }) {
  const frame = document.elementFromPoint(x, y)?.closest('[data-zoomed="true"]')
  if (!frame) return null
  const box = frame.getBoundingClientRect()
  const speed = (position, start, end) =>
    position < start + EDGE ? -SCROLL_SPEED : position > end - EDGE ? SCROLL_SPEED : 0
  const left = speed(x, box.left, box.right)
  const top = speed(y, box.top, box.bottom)
  return left || top ? { frame, left, top } : null
}

// Drags tiles with a mouse, finger or pen. onDrop gets the tile and where it was dropped.
export function useDrag(onDrop) {
  const [dragged, setDragged] = useState(null)
  const [targetKey, setTargetKey] = useState(null)
  const ghost = useRef(null)
  const point = useRef({ x: 0, y: 0 })
  const stop = useRef(null)
  const ignoreClick = useRef(false)
  const latestOnDrop = useRef(onDrop)

  useEffect(() => {
    latestOnDrop.current = onDrop
  })
  useEffect(() => () => stop.current?.(), [])

  // Moves the element directly, because redrawing the board for every movement would be slow.
  function moveGhost() {
    const { x, y } = point.current
    if (ghost.current) ghost.current.style.translate = `calc(${x}px - 50%) calc(${y}px - 50%)`
  }

  function startDrag(event, tile) {
    if (!event.isPrimary || event.button !== 0) return
    stop.current?.()
    const { pointerId, clientX, clientY, pointerType } = event
    const maxLift = pointerType === 'touch' ? TOUCH_LIFT : 0
    const listeners = new AbortController()
    let dragging = false
    let lift = 0
    let edgeSince = null
    let frameRequest

    function finish() {
      listeners.abort()
      cancelAnimationFrame(frameRequest)
      stop.current = null
      setDragged(null)
      setTargetKey(null)
    }

    function followEdge(now) {
      const edge = findEdge(point.current)
      edgeSince = edge ? (edgeSince ?? now) : null
      if (edge && now - edgeSince > EDGE_DELAY) edge.frame.scrollBy(edge.left, edge.top)
      setTargetKey(findTarget(point.current).key)
      frameRequest = requestAnimationFrame(followEdge)
    }

    function handleMove(move) {
      if (move.pointerId !== pointerId) return
      const distance = Math.hypot(move.clientX - clientX, move.clientY - clientY)
      // Rises gradually, so a tile can also be moved just one square.
      lift = Math.min(maxLift, Math.max(lift, distance))
      if (!dragging) {
        if (distance < THRESHOLD) return
        dragging = true
        setDragged(tile)
        frameRequest = requestAnimationFrame(followEdge)
      }
      point.current = { x: move.clientX, y: move.clientY - lift }
      moveGhost()
    }

    function handleUp(up) {
      if (up.pointerId !== pointerId) return
      finish()
      if (!dragging) return
      // The browser may send a click after the drag. It must not select or remove the tile.
      ignoreClick.current = true
      setTimeout(() => {
        ignoreClick.current = false
      })
      latestOnDrop.current(tile, findTarget(point.current))
    }

    const options = { signal: listeners.signal }
    window.addEventListener('pointermove', handleMove, options)
    window.addEventListener('pointerup', handleUp, options)
    window.addEventListener('pointercancel', finish, options)
    // A second finger means that the player wants to zoom.
    window.addEventListener('pointerdown', (other) => other.pointerId !== pointerId && finish(), options)
    stop.current = finish
  }

  function ghostRef(element) {
    ghost.current = element
    // As big as the squares, so the player sees where the tile will land.
    const square = document.querySelector('[data-square]')
    if (element && square) element.style.setProperty('--size', `${square.getBoundingClientRect().width}px`)
    moveGhost()
  }

  function handleClickCapture(event) {
    if (!ignoreClick.current) return
    ignoreClick.current = false
    event.preventDefault()
    event.stopPropagation()
  }

  return { dragged, targetKey, startDrag, ghostRef, handleClickCapture }
}
