import { useRef, useState } from 'react'
import { BONUS_LABELS } from '../lib/messages.js'
import { Tile } from './Tile.jsx'

const ARROWS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }

function describeSquare({ row, col, tile, placed, bonus, isCenter }) {
  const position = `Rad ${row + 1}, kolumn ${col + 1}`
  if (placed) return `${position}, din bricka ${placed.letter}, ta tillbaka`
  if (tile) return `${position}, ${tile.letter}`
  if (isCenter) return `${position}, startruta`
  return bonus ? `${position}, ${BONUS_LABELS[bonus].long}` : `${position}, tom`
}

export function Board({ board, placed, recent, rules, canPlace, onSquareClick }) {
  const center = Math.floor(board.length / 2)
  // Only one square can be reached with Tab. The arrow keys move between the squares.
  const [focused, setFocused] = useState([center, center])
  const element = useRef(null)

  function handleKeyDown(event) {
    const step = ARROWS[event.key]
    if (!step) return
    event.preventDefault()
    const [row, col] = focused.map((value, axis) =>
      Math.min(board.length - 1, Math.max(0, value + step[axis])),
    )
    setFocused([row, col])
    element.current.querySelector(`[data-square="${row},${col}"]`).focus()
  }

  return (
    <div
      className={`board ${canPlace ? 'board-active' : ''}`}
      ref={element}
      role="group"
      aria-label="Spelbräde"
      onKeyDown={handleKeyDown}
    >
      {board.flatMap((squares, row) =>
        squares.map((tile, col) => {
          const key = `${row},${col}`
          const bonus = rules.bonuses[row][col]
          const isCenter = row === center && col === center
          const own = placed.find((other) => other.row === row && other.col === col)
          const shown = own ?? tile

          return (
            <button
              type="button"
              key={key}
              data-square={key}
              className={`square ${bonus && !shown ? `square-${bonus}` : ''}`}
              tabIndex={focused[0] === row && focused[1] === col ? 0 : -1}
              aria-label={describeSquare({ row, col, tile, placed: own, bonus, isCenter })}
              onFocus={() => setFocused([row, col])}
              onClick={() => onSquareClick(row, col, own)}
            >
              {shown ? (
                <Tile
                  letter={shown.letter}
                  isBlank={shown.isBlank}
                  points={rules.points[shown.letter]}
                  className={own ? 'tile-own' : recent.includes(key) ? 'tile-recent' : ''}
                />
              ) : (
                <span aria-hidden="true">{isCenter ? '★' : BONUS_LABELS[bonus]?.short}</span>
              )}
            </button>
          )
        }),
      )}
    </div>
  )
}
