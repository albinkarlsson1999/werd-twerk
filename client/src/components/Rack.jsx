import { Tile } from './Tile.jsx'

export function Rack({ tiles, usedIds, selectedId, rules, disabled, onSelect }) {
  return (
    <div className="rack" role="group" aria-label="Dina brickor">
      {tiles.map(({ id, letter }) => {
        const isBlank = letter === rules.blank
        if (usedIds.includes(id)) return <span className="rack-gap" key={id} />
        return (
          <button
            type="button"
            className="tile-button"
            key={id}
            disabled={disabled}
            aria-pressed={selectedId === id}
            aria-label={isBlank ? 'Blank bricka' : `${letter}, ${rules.points[letter]} poäng`}
            onClick={() => onSelect(id)}
          >
            <Tile letter={isBlank ? '' : letter} points={rules.points[letter]} isBlank={isBlank} />
          </button>
        )
      })}
    </div>
  )
}
