import { Dialog } from './Dialog.jsx'
import { Tile } from './Tile.jsx'

export function BlankDialog({ letters, onChoose, onClose }) {
  return (
    <Dialog title="Välj bokstav" onClose={onClose}>
      <p>Den blanka brickan ger 0 poäng.</p>
      <div className="letter-grid">
        {letters.map((letter) => (
          <button
            type="button"
            className="tile-button"
            key={letter}
            aria-label={letter}
            onClick={() => onChoose(letter)}
          >
            <Tile letter={letter} isBlank />
          </button>
        ))}
      </div>
      <div className="dialog-actions">
        <button type="button" className="button" onClick={onClose}>
          Avbryt
        </button>
      </div>
    </Dialog>
  )
}
