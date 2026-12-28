function Player({ name, score, active, detail }) {
  return (
    <div className={`player ${active ? 'player-active' : ''}`}>
      <span className="player-name">{name}</span>
      <span className="player-score">{score}</span>
      <span className="player-detail">{detail}</span>
    </div>
  )
}

const count = (number, one, many) => `${number} ${number === 1 ? one : many}`

export function Scoreboard({ game }) {
  const active = game.status === 'active'
  const { opponent } = game

  return (
    <section className="scoreboard" aria-label="Poäng">
      <Player
        name="Du"
        score={game.you.score}
        active={active && game.yourTurn}
        detail={active && game.yourTurn ? 'Din tur' : count(game.you.rack.length, 'bricka', 'brickor')}
      />
      <Player
        name="Motståndaren"
        score={opponent.score}
        active={active && !game.yourTurn}
        detail={
          !opponent.joined
            ? 'Har inte gått med'
            : active && !game.yourTurn
              ? 'Funderar …'
              : count(opponent.tileCount, 'bricka', 'brickor')
        }
      />
      <p className="bag">
        <strong>{game.bagCount}</strong> kvar i påsen
      </p>
    </section>
  )
}
