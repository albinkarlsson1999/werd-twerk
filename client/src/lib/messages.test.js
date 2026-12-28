import { describe, expect, test } from 'vitest'
import { errorMessage, moveMessage } from './messages.js'

describe('errorMessage', () => {
  test('lists the words that are not in the dictionary', () => {
    expect(errorMessage({ code: 'INVALID_WORDS', words: ['KN'] })).toBe(
      'KN finns inte i ordlistan.',
    )
    expect(errorMessage({ code: 'INVALID_WORDS', words: ['KN', 'ÅÄ', 'ÖX'] })).toBe(
      'KN, ÅÄ och ÖX finns inte i ordlistan.',
    )
  })

  test('has a general text for unknown errors', () => {
    expect(errorMessage({ code: 'SOMETHING_NEW' })).toBe('Något gick fel. Försök igen.')
    expect(errorMessage({})).toBe('Något gick fel. Försök igen.')
  })
})

describe('moveMessage', () => {
  test('tells which words gave points', () => {
    const words = [{ word: 'ÅRET' }, { word: 'ÖN' }]

    expect(moveMessage({ words, bonus: 0, total: 12 })).toBe('ÅRET och ÖN gav 12 poäng.')
  })

  test('mentions the bonus for using every tile', () => {
    expect(moveMessage({ words: [{ word: 'ÖNSKADE' }], bonus: 40, total: 68 })).toBe(
      'ÖNSKADE gav 68 poäng. Alla brickor på en gång, 40 extra!',
    )
  })
})
