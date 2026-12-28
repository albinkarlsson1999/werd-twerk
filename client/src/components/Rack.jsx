import { Tile } from './Tile.jsx'

export function Rack({ tiles, usedIds, selectedId, rules, disabled, draggedId, onSelect, onDragStart }) {
  return (
    <div className="rack" role="group" aria-label="Dina brickor">
      {tiles.map((tile) => {
        const { id, letter } = tile
        const isBlank = letter === rules.blank
        if (usedIds.includes(id)) return <span className="rack-gap" key={id} data-rack-id={id} />
        return (
          <button
            type="button"
            className={`tile-button ${draggedId === id ? 'dragged' : ''}`}
            key={id}
            data-rack-id={id}
            disabled={disabled}
            aria-pressed={selectedId === id}
            aria-label={isBlank ? 'Blank bricka' : `${letter}, ${rules.points[letter]} poäng`}
            onPointerDown={(event) => onDragStart(event, { ...tile, isBlank })}
            onClick={() => onSelect(id)}
          >
            <Tile letter={isBlank ? '' : letter} points={rules.points[letter]} isBlank={isBlank} />
          </button>
        )
      })}
    </div>
  )
}
