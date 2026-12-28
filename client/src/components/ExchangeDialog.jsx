import { useState } from 'react'
import { Dialog } from './Dialog.jsx'
import { Tile } from './Tile.jsx'

export function ExchangeDialog({ rack, rules, onExchange, onClose }) {
  const [chosen, setChosen] = useState([])

  const toggle = (id) =>
    setChosen((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]))

  return (
    <Dialog title="Byt brickor" onClose={onClose}>
      <p>Välj vilka brickor du vill byta. Sedan är det motståndarens tur.</p>
      <div className="exchange-rack">
        {rack.map(({ id, letter }) => {
          const isBlank = letter === rules.blank
          return (
            <button
              type="button"
              className="tile-button"
              key={id}
              aria-pressed={chosen.includes(id)}
              aria-label={isBlank ? 'Blank bricka' : letter}
              onClick={() => toggle(id)}
            >
              <Tile letter={isBlank ? '' : letter} points={rules.points[letter]} isBlank={isBlank} />
            </button>
          )
        })}
      </div>
      <div className="dialog-actions">
        <button type="button" className="button" onClick={onClose}>
          Avbryt
        </button>
        <button
          type="button"
          className="button button-primary"
          disabled={chosen.length === 0}
          onClick={() =>
            onExchange(rack.filter(({ id }) => chosen.includes(id)).map(({ letter }) => letter))
          }
        >
          {chosen.length === 0 ? 'Byt' : `Byt ${chosen.length}`}
        </button>
      </div>
    </Dialog>
  )
}
