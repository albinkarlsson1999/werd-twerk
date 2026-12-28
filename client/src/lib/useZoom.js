import { useEffect, useRef, useState } from 'react'
import { MAX_ZOOM, clampZoom, zoomAround } from './zoom.js'

const BUTTON_ZOOM = 2

// Zooms the board inside its frame, by pinching or with a button. The rest of the page stays put.
export function useZoom() {
  const [frame, setFrame] = useState(null)
  const [zoomed, setZoomed] = useState(false)
  const zoom = useRef(1)

  // point is the place in the frame that should stay under the fingers.
  function apply(element, nextZoom, point, from = point) {
    const next = clampZoom(nextZoom)
    const left = zoomAround(element.scrollLeft, from.x, point.x, next / zoom.current)
    const top = zoomAround(element.scrollTop, from.y, point.y, next / zoom.current)
    zoom.current = next
    element.style.setProperty('--zoom', next)
    element.dataset.zoomed = next > 1
    element.scrollLeft = left
    element.scrollTop = top
    setZoomed(next > 1)
  }

  useEffect(() => {
    if (!frame) return
    let last = null

    function measure({ touches: [a, b] }) {
      const box = frame.getBoundingClientRect()
      return {
        distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
        x: (a.clientX + b.clientX) / 2 - box.left,
        y: (a.clientY + b.clientY) / 2 - box.top,
      }
    }
    function handleTouch(event) {
      if (event.touches.length !== 2) {
        last = null
        return
      }
      // Stops the browser from zooming the whole page.
      event.preventDefault()
      const current = measure(event)
      if (last) apply(frame, zoom.current * (current.distance / last.distance), current, last)
      last = current
    }

    const types = ['touchstart', 'touchmove', 'touchend', 'touchcancel']
    for (const type of types) frame.addEventListener(type, handleTouch, { passive: false })
    return () => {
      for (const type of types) frame.removeEventListener(type, handleTouch)
    }
  }, [frame])

  function toggleZoom() {
    const middle = { x: frame.clientWidth / 2, y: frame.clientHeight / 2 }
    apply(frame, zoomed ? 1 : Math.min(BUTTON_ZOOM, MAX_ZOOM), middle)
  }

  return { frameRef: setFrame, zoomed, toggleZoom }
}
