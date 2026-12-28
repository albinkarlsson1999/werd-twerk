import { useState } from 'react'
import { LinkForm } from '../components/LinkForm.jsx'
import { Logo } from '../components/Logo.jsx'
import { createGame } from '../lib/api.js'
import { errorMessage } from '../lib/messages.js'
import { forgetGame, getSavedGames, saveGame } from '../lib/savedGames.js'

const formatDate = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'medium', timeStyle: 'short' })

const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches

export function StartPage({ rules }) {
  const [games, setGames] = useState(getSavedGames)
  const [error, setError] = useState(null)
  const [creating, setCreating] = useState(false)

  async function startGame() {
    setCreating(true)
    setError(null)
    try {
      const { token, inviteCode } = await createGame()
      saveGame({ token, inviteCode })
      window.location.hash = `/parti/${token}`
    } catch (failure) {
      setError(errorMessage(failure))
      setCreating(false)
    }
  }

  return (
    <main className="start">
      <Logo />
      <p className="lead">Lägg ord, täck bonusrutor och slå en vän. En tur i taget.</p>
      <button
        type="button"
        className="button button-primary button-large"
        disabled={creating || !rules}
        onClick={startGame}
      >
        Nytt parti
      </button>
      {error && (
        <p className="notice notice-error" role="alert">
          {error}
        </p>
      )}

      {games.length > 0 && (
        <section className="panel saved">
          <h2>Dina partier</h2>
          <ul>
            {games.map(({ token, savedAt }) => {
              const started = formatDate.format(savedAt)
              return (
                <li key={token}>
                  <a href={`#/parti/${token}`}>Parti från {started}</a>
                  <button
                    type="button"
                    className="link-button"
                    aria-label={`Ta bort partiet från ${started} ur listan`}
                    onClick={() => {
                      forgetGame(token)
                      setGames(getSavedGames())
                    }}
                  >
                    Ta bort
                  </button>
                </li>
              )
            })}
          </ul>
          <p className="hint">
            Listan finns bara i den här webbläsaren. Tar du bort ett parti behöver du länken för att
            hitta tillbaka.
          </p>
        </section>
      )}

      {isInstalled() && <LinkForm />}
    </main>
  )
}
