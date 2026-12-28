import { useEffect, useState } from 'react'
import { fetchRules } from './lib/api.js'
import { GamePage } from './pages/GamePage.jsx'
import { JoinPage } from './pages/JoinPage.jsx'
import { StartPage } from './pages/StartPage.jsx'

const RETRY_INTERVAL = 3000

// The address after # is never sent to the server, so the secret codes stay out of its logs.
function useRoute() {
  const [hash, setHash] = useState(window.location.hash)
  useEffect(() => {
    const update = () => setHash(window.location.hash)
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  const [, page, code] = hash.replace(/^#/, '').split('/')
  return { page, code }
}

// The rules never change during a visit, so they are only fetched once.
function useRules() {
  const [rules, setRules] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let timer
    let stopped = false
    async function load() {
      try {
        const loaded = await fetchRules()
        if (!stopped) setRules(loaded)
      } catch {
        if (stopped) return
        setFailed(true)
        timer = setTimeout(load, RETRY_INTERVAL)
      }
    }
    load()
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [])
  return { rules, failed }
}

function App() {
  const { page, code } = useRoute()
  const { rules, failed } = useRules()

  let content = <StartPage rules={rules} />
  if (page === 'bjud-in' && code) content = <JoinPage key={code} inviteCode={code} />
  if (page === 'parti' && code) {
    // key gives every game its own state.
    content = rules && <GamePage key={code} token={code} rules={rules} />
  }

  return (
    <>
      {failed && !rules && (
        <p className="connection-error" role="alert">
          Kunde inte nå servern. Försöker igen …
        </p>
      )}
      {content}
    </>
  )
}

export default App
