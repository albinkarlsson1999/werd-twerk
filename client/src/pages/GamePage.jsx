import { useEffect, useState } from 'react'
import { BlankDialog } from '../components/BlankDialog.jsx'
import { Board } from '../components/Board.jsx'
import { ConfirmDialog } from '../components/Dialog.jsx'
import { ExchangeDialog } from '../components/ExchangeDialog.jsx'
import { InvitePanel } from '../components/InvitePanel.jsx'
import { Rack } from '../components/Rack.jsx'
import { Scoreboard } from '../components/Scoreboard.jsx'
import { Tile } from '../components/Tile.jsx'
import { BONUS_LABELS, END_REASONS, moveMessage } from '../lib/messages.js'
import { moveTile, shuffle, syncRack } from '../lib/rack.js'
import { getSavedGames, saveGame } from '../lib/savedGames.js'
import { useDrag } from '../lib/useDrag.js'
import { useGame } from '../lib/useGame.js'
import { usePreview } from '../lib/usePreview.js'
import { useZoom } from '../lib/useZoom.js'

const RESULTS = { won: 'Du vann!', lost: 'Du förlorade', draw: 'Oavgjort' }

function endText({ endReason, result }) {
  if (endReason === 'RESIGNED') return result === 'won' ? 'Motståndaren gav upp.' : 'Du gav upp.'
  return END_REASONS[endReason]
}

export function GamePage({ token, rules }) {
  const { game, recent, notice, setNotice, fatalError, offline, sending, makeMove } = useGame(token)
  const [syncedGame, setSyncedGame] = useState(null)
  const [rack, setRack] = useState([])
  const [placed, setPlaced] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [dialog, setDialog] = useState(null)
  const { frameRef, zoomed, toggleZoom } = useZoom()
  const { dragged, targetKey, startDrag, ghostRef, handleClickCapture } = useDrag(handleDrop)
  const inviteCode = getSavedGames().find((saved) => saved.token === token)?.inviteCode

  // Remember games that were opened through their link too.
  const loaded = game !== null
  useEffect(() => {
    if (loaded && !getSavedGames().some((saved) => saved.token === token)) saveGame({ token })
  }, [loaded, token])

  // Match the tiles on screen with a new answer from the server, before anything is drawn.
  if (game !== syncedGame) {
    // Squares that are now filled hold either the word just played or a word from the opponent.
    const isCovered = ({ row, col }) => game.board[row][col] !== null
    const coveredIds = placed.filter(isCovered).map(({ id }) => id)
    const nextRack = syncRack(
      rack.filter(({ id }) => !coveredIds.includes(id)),
      game.you.rack,
    )
    const isStillPlaced = (tile) => !isCovered(tile) && nextRack.some(({ id }) => id === tile.id)
    setSyncedGame(game)
    setRack(nextRack)
    setPlaced(game.status === 'active' ? placed.filter(isStillPlaced) : [])
  }

  const tiles = placed.map(({ row, col, letter, isBlank }) => ({ row, col, letter, isBlank }))
  const points = usePreview(token, game?.board, tiles)

  if (fatalError) {
    return (
      <main className="start">
        <p className="lead">{fatalError}</p>
        <a href="#/">Till startsidan</a>
      </main>
    )
  }
  if (!game) {
    return (
      <main className="start">
        <p className="lead" role="status">
          {offline ? 'Kunde inte nå servern. Försöker igen …' : 'Hämtar partiet …'}
        </p>
      </main>
    )
  }

  const active = game.status === 'active'
  const canMove = active && game.yourTurn && !sending
  const canExchange = game.bagCount >= rules.rackSize
  const closeDialog = () => setDialog(null)

  function place(tile, row, col, letter, isBlank) {
    setPlaced((current) => [...current, { id: tile.id, row, col, letter, isBlank }])
    setSelectedId(null)
    setNotice(null)
  }

  function placeFromRack(tile, row, col) {
    if (tile.letter === rules.blank) setDialog({ type: 'blank', tile, row, col })
    else place(tile, row, col, tile.letter, false)
  }

  function handleDragStart(event, tile) {
    if (active && !sending) startDrag(event, tile)
  }

  function handleDrop(tile, target) {
    if (!active || sending) return
    const isOnBoard = placed.some(({ id }) => id === tile.id)

    if (target.type === 'square') {
      const { row, col } = target
      const isTaken = game.board[row][col] || placed.some((own) => own.row === row && own.col === col)
      if (isTaken) return
      if (!isOnBoard) return placeFromRack(tile, row, col)
      setPlaced((current) => current.map((own) => (own.id === tile.id ? { ...own, row, col } : own)))
      return
    }
    if (isOnBoard) setPlaced((current) => current.filter(({ id }) => id !== tile.id))
    if (target.type === 'rack') setRack((current) => moveTile(current, tile.id, target.id))
  }

  function handleSquareClick(row, col, own) {
    if (!active || sending) return
    if (own) {
      setPlaced((current) => current.filter(({ id }) => id !== own.id))
      return
    }
    const tile = rack.find(({ id }) => id === selectedId)
    if (!tile || game.board[row][col]) return
    placeFromRack(tile, row, col)
  }

  async function play() {
    await makeMove({ type: 'play', tiles }, ({ move }) => moveMessage(move))
  }

  function recall() {
    setPlaced([])
    setSelectedId(null)
    setNotice(null)
  }

  async function makeOtherMove(move, text) {
    closeDialog()
    recall()
    await makeMove(move, text && (() => text))
  }

  const status = offline ? { kind: 'error', text: 'Ingen kontakt med servern. Försöker igen …' } : notice
  const playLabel = points === null ? 'Lägg ord' : `Lägg ord · ${points} poäng`
  const hint = game.yourTurn
    ? 'Dra dina brickor till brädet.'
    : 'Väntar på motståndaren. Du kan planera ditt nästa ord så länge.'

  return (
    <main className="game" onClickCapture={handleClickCapture}>
      <header className="game-header">
        <a className="brand" href="#/">
          Werd Twerk
        </a>
        <button type="button" className="button zoom-button" onClick={toggleZoom}>
          {zoomed ? 'Visa hela' : 'Zooma in'}
        </button>
      </header>

      <Scoreboard game={game} />

      <div className="messages" aria-live="polite">
        {!active && (
          <section className={`panel result result-${game.result}`}>
            <h2>{RESULTS[game.result]}</h2>
            <p>{endText(game)}</p>
            <a className="button button-primary" href="#/">
              Till startsidan
            </a>
          </section>
        )}
        {(active || offline) && (
          <p className={`notice ${status ? `notice-${status.kind}` : ''}`}>{status?.text ?? hint}</p>
        )}
        {/* An installed app has no reload button, and a login that has expired needs one. */}
        {offline && (
          <button type="button" className="link-button" onClick={() => window.location.reload()}>
            Ladda om sidan
          </button>
        )}
      </div>

      {active && !game.opponent.joined && inviteCode && <InvitePanel inviteCode={inviteCode} />}

      <Board
        board={game.board}
        placed={placed}
        recent={recent}
        rules={rules}
        canPlace={selectedId !== null}
        draggedId={dragged?.id}
        targetKey={targetKey}
        frameRef={frameRef}
        onSquareClick={handleSquareClick}
        onDragStart={handleDragStart}
      />

      <div className="tray">
        <div className="rack-area">
          <Rack
            tiles={rack}
            usedIds={placed.map(({ id }) => id)}
            selectedId={selectedId}
            rules={rules}
            disabled={!active || sending}
            draggedId={dragged?.id}
            onSelect={(id) => setSelectedId((current) => (current === id ? null : id))}
            onDragStart={handleDragStart}
          />
        </div>

        {active && (
          <section className="actions" aria-label="Drag">
            <button
              type="button"
              className="button button-primary action-play"
              disabled={!canMove || placed.length === 0}
              onClick={play}
            >
              {sending ? 'Skickar …' : playLabel}
            </button>
            {placed.length > 0 ? (
              <button type="button" className="button" disabled={sending} onClick={recall}>
                Ångra
              </button>
            ) : (
              <button type="button" className="button" onClick={() => setRack(shuffle)}>
                Blanda
              </button>
            )}
            <button
              type="button"
              className="button"
              disabled={!canMove || !canExchange}
              title={canExchange ? undefined : 'Det måste finnas minst sju brickor i påsen'}
              onClick={() => setDialog({ type: 'exchange' })}
            >
              Byt
            </button>
            <button
              type="button"
              className="button"
              disabled={!canMove}
              onClick={() => setDialog({ type: 'pass' })}
            >
              Passa
            </button>
            <button
              type="button"
              className="button button-quiet"
              disabled={sending}
              onClick={() => setDialog({ type: 'resign' })}
            >
              Ge upp
            </button>
          </section>
        )}
      </div>

      <ul className="legend" aria-label="Bonusrutor">
        {Object.entries(BONUS_LABELS).map(([bonus, { short, long }]) => (
          <li key={bonus}>
            <span className={`legend-square square-${bonus}`} aria-hidden="true">
              {short}
            </span>
            {long}
          </li>
        ))}
      </ul>

      {dragged && (
        <div className="ghost" ref={ghostRef}>
          <Tile
            letter={dragged.letter === rules.blank ? '' : dragged.letter}
            points={rules.points[dragged.letter]}
            isBlank={dragged.isBlank}
          />
        </div>
      )}

      {dialog?.type === 'blank' && (
        <BlankDialog
          letters={Object.keys(rules.points).filter((letter) => letter !== rules.blank)}
          onClose={closeDialog}
          onChoose={(letter) => {
            place(dialog.tile, dialog.row, dialog.col, letter, true)
            closeDialog()
          }}
        />
      )}
      {dialog?.type === 'exchange' && (
        <ExchangeDialog
          rack={rack}
          rules={rules}
          onClose={closeDialog}
          onExchange={(letters) =>
            makeOtherMove({ type: 'exchange', letters }, 'Du bytte brickor.')
          }
        />
      )}
      {dialog?.type === 'pass' && (
        <ConfirmDialog
          title="Vill du passa?"
          text="Turen går över till motståndaren. Efter tre pass i rad är partiet slut."
          confirmLabel="Passa"
          onClose={closeDialog}
          onConfirm={() => makeOtherMove({ type: 'pass' }, 'Du passade.')}
        />
      )}
      {dialog?.type === 'resign' && (
        <ConfirmDialog
          title="Vill du ge upp?"
          text="Motståndaren vinner partiet. Det går inte att ångra."
          confirmLabel="Ge upp"
          danger
          onClose={closeDialog}
          onConfirm={() => makeOtherMove({ type: 'resign' })}
        />
      )}
    </main>
  )
}
