import { describe, expect, test } from 'vitest'
import { shuffle, syncRack } from './rack.js'

const letters = (rack) => rack.map(({ letter }) => letter).join('')

describe('shuffle', () => {
  const tiles = syncRack([], [...'ÖNSKAR_'])

  test('keeps exactly the same tiles', () => {
    const shuffled = shuffle(tiles)

    expect(shuffled).toHaveLength(7)
    expect(new Set(shuffled)).toEqual(new Set(tiles))
  })

  test('changes the order', () => {
    // The chance that 20 shuffles all give the original order is practically zero.
    const orders = Array.from({ length: 20 }, () => letters(shuffle(tiles)))

    expect(orders.some((order) => order !== 'ÖNSKAR_')).toBe(true)
  })

  test('does not change the original', () => {
    shuffle(tiles)

    expect(letters(tiles)).toBe('ÖNSKAR_')
  })

  test('handles an empty rack', () => {
    expect(shuffle([])).toEqual([])
  })
})

describe('syncRack', () => {
  test('gives every tile its own id, even when the letters are the same', () => {
    const rack = syncRack([], ['A', 'A', '_'])

    expect(new Set(rack.map(({ id }) => id)).size).toBe(3)
  })

  test('keeps the player\'s own order when nothing has changed', () => {
    const rack = syncRack([], [...'ÅÄÖ']).reverse()

    expect(syncRack(rack, [...'ÅÄÖ'])).toEqual(rack)
  })

  test('removes used tiles and adds new ones last', () => {
    const rack = syncRack([], [...'KATT'])
    const next = syncRack(rack, [...'TKÖ'])

    expect(letters(next)).toBe('KTÖ')
    expect(next.slice(0, 2)).toEqual([rack[0], rack[2]])
  })
})
