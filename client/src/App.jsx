import { useEffect, useState } from 'react'

const statusText = {
  loading: 'Kontrollerar servern …',
  ok: 'Servern är igång',
  error: 'Kunde inte nå servern',
}

function App() {
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    const controller = new AbortController()

    async function checkHealth() {
      try {
        const response = await fetch('/api/health', { signal: controller.signal })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const data = await response.json()
        setStatus(data.status === 'ok' ? 'ok' : 'error')
      } catch {
        if (!controller.signal.aborted) setStatus('error')
      }
    }

    checkHealth()
    return () => controller.abort()
  }, [])

  return (
    <main>
      <h1>Werd Twerk</h1>
      <p role="status">{statusText[status]}</p>
    </main>
  )
}

export default App
