import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchGame, sendMove } from './api.js'
import { errorMessage } from './messages.js'

const WAITING_INTERVAL = 3000
const OWN_TURN_INTERVAL = 15000

const newSquares = (before, after) =>
  after.board.flatMap((squares, row) =>
    squares.flatMap((tile, col) => (tile && !before.board[row][col] ? [`${row},${col}`] : [])),
  )

function describeOpponentMove(before, after, placed) {
  if (after.status === 'finished') return null
  if (!before.opponent.joined && after.opponent.joined) return 'Motståndaren har gått med.'
  if (before.yourTurn || !after.yourTurn) return null
  if (placed.length === 0) return 'Motståndaren lade inget ord. Din tur!'
  return `Motståndaren fick ${after.opponent.score - before.opponent.score} poäng. Din tur!`
}

// Loads a game, keeps it up to date and sends moves.
export function useGame(token) {
  const [game, setGame] = useState(null)
  const [recent, setRecent] = useState([])
  const [notice, setNotice] = useState(null)
  const [fatalError, setFatalError] = useState(null)
  const [offline, setOffline] = useState(false)
  const [sending, setSending] = useState(false)
  const latest = useRef(null)
  // Goes up with every move, so an answer that was requested before the move can be ignored.
  const moveCount = useRef(0)

  const update = useCallback((next) => {
    const before = latest.current
    latest.current = next
    setGame(next)
    if (!before) return
    const placed = newSquares(before, next)
    if (placed.length > 0) setRecent(placed)
    const text = describeOpponentMove(before, next, placed)
    if (text) setNotice({ kind: 'info', text })
  }, [])

  useEffect(() => {
    let timer
    let stopped = false

    async function poll() {
      const startedAt = moveCount.current
      try {
        const next = await fetchGame(token)
        if (stopped) return
        setOffline(false)
        if (startedAt === moveCount.current) update(next)
      } catch (error) {
        if (stopped) return
        if (error.code === 'GAME_NOT_FOUND') return setFatalError(errorMessage(error))
        setOffline(true)
      }
      const current = latest.current
      if (current?.status === 'finished') return
      const waiting = !current?.yourTurn || !current.opponent.joined
      timer = setTimeout(poll, waiting ? WAITING_INTERVAL : OWN_TURN_INTERVAL)
    }

    poll()
    return () => {
      stopped = true
      clearTimeout(timer)
    }
    // Restart when the turn changes, so waiting for the opponent starts right away.
  }, [token, update, game?.yourTurn])

  // Returns the answer, or null if the move was not accepted.
  const makeMove = useCallback(
    async (move, describe) => {
      moveCount.current += 1
      setSending(true)
      setNotice(null)
      try {
        const answer = await sendMove(token, move)
        moveCount.current += 1
        update(answer.game)
        setNotice(describe ? { kind: 'success', text: describe(answer) } : null)
        return answer
      } catch (error) {
        setNotice({ kind: 'error', text: errorMessage(error) })
        return null
      } finally {
        setSending(false)
      }
    },
    [token, update],
  )

  return { game, recent, notice, setNotice, fatalError, offline, sending, makeMove }
}
