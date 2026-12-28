// The face of a tile. A blank tile shows its chosen letter, but no points.
export function Tile({ letter, points, isBlank = false, className = '' }) {
  return (
    <span className={`tile ${isBlank ? 'tile-blank' : ''} ${className}`} aria-hidden="true">
      <span className="tile-letter">{letter}</span>
      {!isBlank && points > 0 && <span className="tile-points">{points}</span>}
    </span>
  )
}
