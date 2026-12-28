import { useState } from 'react'
import { findRoute } from '../lib/links.js'

// On iPhone, links always open in Safari, which does not share its games with the installed app.
// Pasting the link here opens it in the app instead.
export function LinkForm() {
  const [failed, setFailed] = useState(false)

  function open(event) {
    event.preventDefault()
    const route = findRoute(new FormData(event.target).get('link'))
    if (route) window.location.hash = route
    else setFailed(true)
  }

  return (
    <form className="panel link-form" onSubmit={open}>
      <h2>Har du en länk?</h2>
      <p>Klistra in en inbjudan eller länken till ett parti för att öppna det här i appen.</p>
      <div className="field-row">
        <input name="link" aria-label="Länk" autoComplete="off" onChange={() => setFailed(false)} />
        <button type="submit" className="button">
          Öppna
        </button>
      </div>
      {failed && (
        <p className="notice-error" role="alert">
          Länken känns inte igen. Kontrollera att hela kom med.
        </p>
      )}
    </form>
  )
}
