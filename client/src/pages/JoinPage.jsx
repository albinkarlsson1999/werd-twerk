import { useState } from 'react'
import { Logo } from '../components/Logo.jsx'
import { joinGame } from '../lib/api.js'
import { errorMessage } from '../lib/messages.js'
import { getSavedGames, saveGame } from '../lib/savedGames.js'

export function JoinPage({ inviteCode }) {
  const [error, setError] = useState(null)
  const [joining, setJoining] = useState(false)
  const isOwnInvite = getSavedGames().some((game) => game.inviteCode === inviteCode)

  async function join() {
    setJoining(true)
    setError(null)
    try {
      const { token } = await joinGame(inviteCode)
      saveGame({ token })
      // replace, so the back button does not lead to the used invite.
      window.location.replace(`#/parti/${token}`)
    } catch (failure) {
      setError(errorMessage(failure))
      setJoining(false)
    }
  }

  return (
    <main className="start">
      <Logo />
      <p className="lead">
        {isOwnInvite
          ? 'Det här är din egen inbjudan. Skicka länken till den du vill spela mot. Går du med själv kan ingen annan använda den.'
          : 'Du är inbjuden till ett parti.'}
      </p>
      <button
        type="button"
        className="button button-primary button-large"
        disabled={joining}
        onClick={join}
      >
        {isOwnInvite ? 'Gå med ändå' : 'Gå med i partiet'}
      </button>
      {error && (
        <p className="notice notice-error" role="alert">
          {error}
        </p>
      )}
      <a href="#/">Till startsidan</a>
    </main>
  )
}
