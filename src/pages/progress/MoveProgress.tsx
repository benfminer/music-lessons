import { useState } from 'react'
import { Button } from '../../components/ui/controls'
import { useStore } from '../../state/store'
import { exportProgress, parseProgress, summarize, type ImportResult } from '../../state/transfer'

type Pending = Extract<ImportResult, { ok: true }>['data']

/** Copy your progress as a code on one computer, paste it on another. */
export function MoveProgress() {
  const [copied, setCopied] = useState<'idle' | 'copied' | 'manual'>('idle')
  const [code, setCode] = useState('')
  const [paste, setPaste] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState<Pending | null>(null)
  const [loaded, setLoaded] = useState(false)

  const copy = async () => {
    const text = exportProgress(useStore.getState())
    setCode(text)
    try {
      await navigator.clipboard.writeText(text)
      setCopied('copied')
    } catch {
      // clipboard blocked: show the code so it can be selected by hand
      setCopied('manual')
    }
  }

  const check = () => {
    setLoaded(false)
    const r = parseProgress(paste)
    if (r.ok) {
      setError('')
      setPending(r.data)
    } else {
      setError(r.error)
      setPending(null)
    }
  }

  const load = () => {
    if (!pending) return
    const unlockAll = useStore.getState().settings.unlockAll
    // the unlock switch belongs to this computer, so it is not overwritten
    useStore.setState({ ...pending, settings: { ...pending.settings, unlockAll }, toast: [] })
    setPending(null)
    setPaste('')
    setLoaded(true)
  }

  const info = pending ? summarize(pending) : null

  return (
    <section className="grid gap-4 rounded-[24px] bg-panel p-5 md:grid-cols-2" aria-label="Move your progress">
      <div className="flex flex-col gap-3">
        <h2 className="font-semibold">Move your progress to another computer</h2>
        <p className="text-sm text-soft">Progress is saved in this browser only. Copy it here, send the code to yourself (email, Messages, a note), then paste it on the other computer.</p>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm" onClick={copy}>Copy my progress</Button>
          {copied === 'copied' && <span className="text-sm text-good" role="status">Copied. Paste it on your other computer.</span>}
          {copied === 'manual' && <span className="text-sm text-soft" role="status">Select the code below and copy it.</span>}
        </div>
        {copied !== 'idle' && (
          <textarea
            readOnly
            value={code}
            aria-label="Your progress code"
            data-testid="progress-code"
            onFocus={(e) => e.currentTarget.select()}
            className="h-20 w-full resize-none break-all rounded-[14px] border border-line bg-white p-3 font-mono text-xs text-soft"
          />
        )}
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="font-semibold">Paste progress from another computer</h2>
        <textarea
          value={paste}
          onChange={(e) => { setPaste(e.target.value); setError(''); setPending(null); setLoaded(false) }}
          placeholder="Paste a progress code here"
          aria-label="Paste a progress code"
          className="h-20 w-full resize-none break-all rounded-[14px] border border-line bg-white p-3 font-mono text-xs"
        />
        {pending && info ? (
          <div className="flex flex-wrap items-center gap-2 text-sm" role="status">
            <span>This code has {info.lessons} lesson{info.lessons === 1 ? '' : 's'} done and {info.stars} star{info.stars === 1 ? '' : 's'}. Loading it replaces the progress on this computer.</span>
            <Button size="sm" variant="primary" onClick={load}>Yes, load it</Button>
            <Button size="sm" variant="ghost" onClick={() => setPending(null)}>Cancel</Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm" onClick={check} disabled={!paste.trim()}>Load progress</Button>
            {error && <span className="text-sm text-bad" role="alert">{error}</span>}
            {loaded && <span className="text-sm text-good" role="status">Progress loaded.</span>}
          </div>
        )}
      </div>
    </section>
  )
}
