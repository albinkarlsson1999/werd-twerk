import { describe, expect, test } from 'vitest'
import { findRoute } from './links.js'

const code = 'aB3_-'.repeat(8) + 'xyz'

describe('findRoute', () => {
  test.each(['parti', 'bjud-in'])('finds the address of a %s link', (page) => {
    expect(findRoute(`https://example.com/#/${page}/${code}`)).toBe(`#/${page}/${code}`)
  })

  test('finds a link inside a message', () => {
    expect(findRoute(`Spela med mig! https://example.com/#/bjud-in/${code} Kram`)).toBe(
      `#/bjud-in/${code}`,
    )
  })

  test.each(['', 'hej', 'https://example.com/', 'https://example.com/#/parti/kort', `#/annat/${code}`])(
    'finds nothing in %j',
    (text) => {
      expect(findRoute(text)).toBeNull()
    },
  )
})
