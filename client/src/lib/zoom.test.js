import { expect, test } from 'vitest'
import { MAX_ZOOM, clampZoom, zoomAround } from './zoom.js'

test('the zoom stays between the whole board and the maximum', () => {
  expect(clampZoom(0.3)).toBe(1)
  expect(clampZoom(1.02)).toBe(1)
  expect(clampZoom(1.7)).toBe(1.7)
  expect(clampZoom(9)).toBe(MAX_ZOOM)
})

test('the point under the fingers stays where it is', () => {
  // 100 pixels in, twice as big: that point is now at 200, so scroll 100.
  expect(zoomAround(0, 100, 100, 2)).toBe(100)
  expect(zoomAround(100, 100, 100, 0.5)).toBe(0)
})

test('the board follows fingers that move without pinching', () => {
  expect(zoomAround(50, 100, 80, 1)).toBe(70)
})
