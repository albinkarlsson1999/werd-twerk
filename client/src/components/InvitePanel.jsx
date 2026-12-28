import { useRef, useState } from 'react'

export function InvitePanel({ inviteCode }) {
  const [copied, setCopied] = useState(false)
  const input = useRef(null)
  const link = `${window.location.origin}/#/bjud-in/${inviteCode}`

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      // Copying can be blocked. Select the text so it can be copied by hand.
      input.current.select()
    }
  }

  return (
    <section className="panel invite">
      <h2>Bjud in din motståndare</h2>
      <p>Skicka länken till den du vill spela mot. Den fungerar en gång.</p>
      <div className="invite-row">
        <input
          ref={input}
          readOnly
          value={link}
          aria-label="Inbjudningslänk"
          onFocus={(event) => event.target.select()}
        />
        <button type="button" className="button button-primary" onClick={copy}>
          {copied ? 'Kopierad!' : 'Kopiera'}
        </button>
      </div>
    </section>
  )
}
