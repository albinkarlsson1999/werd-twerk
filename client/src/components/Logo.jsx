import { Tile } from './Tile.jsx'

const WORDS = ['WERD', 'TWERK']

export function Logo() {
  return (
    <h1 className="logo" aria-label="Werd Twerk">
      {WORDS.map((word) => (
        <span className="logo-word" key={word}>
          {[...word].map((letter, index) => (
            <Tile key={index} letter={letter} />
          ))}
        </span>
      ))}
    </h1>
  )
}
