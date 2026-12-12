import { ArrowUp, MessageCircle, X } from 'lucide-react'
import { type CSSProperties, type FormEvent, type KeyboardEvent, useCallback, useEffect, useRef, useState } from 'react'
import { profile } from '../data'

type Msg = { role: 'user' | 'assistant'; content: string }
type Session = { token: string; expiresAt: number }

const MAX_CHARS = 500
const STORE = 'chat:v1'

const suggestions = [
  { text: 'What is he working on now?' },
  { text: 'Which projects use React?' },
  { text: 'Tell me about the Money app' },
  { text: 'මොන වගේ projects ද කරලා තියෙන්නේ?', si: true },
]

const hasSinhala = (s: string) => /[඀-෿]/.test(s)

/** Opens the chat from anywhere, e.g. the command palette. */
export const openChat = () => window.dispatchEvent(new Event('open-chat'))

export function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Msg[]>(() => {
    try {
      return JSON.parse(sessionStorage.getItem(STORE) ?? '[]') as Msg[]
    } catch {
      return []
    }
  })
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const session = useRef<Session | null>(null)
  const abort = useRef<AbortController | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const onOpen = () => setOpen(true)
    window.addEventListener('open-chat', onOpen)
    return () => window.removeEventListener('open-chat', onOpen)
  }, [])

  useEffect(() => {
    if (!busy) sessionStorage.setItem(STORE, JSON.stringify(messages))
  }, [messages, busy])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, open])

  const close = useCallback(() => {
    setOpen(false)
    buttonRef.current?.focus()
  }, [])

  const getSession = async (fresh = false): Promise<string> => {
    const s = session.current
    if (!fresh && s && s.expiresAt - Date.now() > 60_000) return s.token
    const res = await fetch('/api/session', { method: 'POST' })
    const data = (await res.json().catch(() => ({}))) as Partial<Session> & { error?: string }
    if (!res.ok || !data.token) throw new Error(data.error ?? 'The chat is unavailable right now.')
    session.current = { token: data.token, expiresAt: data.expiresAt ?? Date.now() + 25 * 60_000 }
    return data.token
  }

  const send = async (text: string) => {
    const q = text.trim()
    if (!q || busy) return
    if (q.length > MAX_CHARS) {
      setError(`Keep it under ${MAX_CHARS} characters.`)
      return
    }
    setError(null)
    setInput('')
    const history: Msg[] = [...messages, { role: 'user', content: q }]
    setMessages([...history, { role: 'assistant', content: '' }])
    setBusy(true)
    const ctrl = new AbortController()
    abort.current = ctrl

    try {
      const post = async (fresh: boolean) =>
        fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: await getSession(fresh), messages: history }),
          signal: ctrl.signal,
        })
      let res = await post(false)
      if (res.status === 401) res = await post(true)
      if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => ({}))) as { error?: string }
        throw new Error(data.error ?? 'Something went wrong. Please try again.')
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let answer = ''
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        answer += decoder.decode(value, { stream: true })
        setMessages([...history, { role: 'assistant', content: answer }])
      }
      answer += decoder.decode()
      setMessages([...history, { role: 'assistant', content: answer.trim() || 'Sorry, I have no answer for that.' }])
    } catch (e) {
      if ((e as Error).name === 'AbortError') {
        setMessages(history.slice(0, -1))
      } else {
        // Drop the unanswered turn so the conversation stays valid.
        setMessages(history.slice(0, -1))
        setInput(q)
        setError((e as Error).message || 'Something went wrong. Please try again.')
      }
    } finally {
      setBusy(false)
      abort.current = null
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    void send(input)
  }

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      void send(input)
    }
  }

  const reset = () => {
    abort.current?.abort()
    setMessages([])
    setError(null)
    inputRef.current?.focus()
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-controls="chat-panel"
        className={`fixed right-4 bottom-4 z-40 flex h-11 items-center gap-2 rounded-full bg-fg pr-4 pl-3.5 text-sm font-medium text-bg shadow-soft transition-[transform,opacity] duration-200 hover:opacity-90 active:scale-[0.98] sm:right-6 sm:bottom-6 ${open ? 'pointer-events-none translate-y-2 opacity-0' : ''}`}
      >
        <MessageCircle className="size-[18px]" strokeWidth={1.5} />
        Ask about me
      </button>

      {open && (
        <section
          id="chat-panel"
          role="dialog"
          aria-label={`Ask about ${profile.name}`}
          onKeyDown={(e) => e.key === 'Escape' && close()}
          className="rise fixed inset-x-3 bottom-3 z-50 flex h-[min(600px,calc(100svh-24px))] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-soft sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[400px]"
        >
          <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
            <div>
              <p className="text-sm font-medium">Ask about {profile.name.split(' ')[0]}</p>
              <p className="mt-0.5 text-xs text-faint">AI answers from this site. It can make mistakes.</p>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button type="button" onClick={reset} className="rounded-md px-2 py-1 text-xs whitespace-nowrap text-muted transition-colors hover:bg-raised hover:text-fg">
                  New chat
                </button>
              )}
              <button type="button" onClick={close} aria-label="Close chat" className="grid size-8 place-items-center rounded-md text-muted transition-colors hover:bg-raised hover:text-fg">
                <X className="size-4" strokeWidth={1.5} />
              </button>
            </div>
          </header>

          <div ref={listRef} className="flex-1 overflow-y-auto px-5 py-4" aria-live="polite">
            {messages.length === 0 ? (
              <div>
                <p className="text-sm leading-relaxed text-muted">
                  Ask about my projects, experience or the tools I use. English, Sinhala or Singlish all work.
                </p>
                <ul className="mt-4 flex flex-col items-start gap-2">
                  {suggestions.map((s) => (
                    <li key={s.text}>
                      <button
                        type="button"
                        onClick={() => void send(s.text)}
                        className={`rounded-lg border border-line px-3 py-2 text-left text-sm transition-colors hover:border-line-strong hover:bg-raised ${s.si ? 'font-si' : ''}`}
                      >
                        {s.text}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <ol className="flex flex-col gap-4">
                {messages.map((m, i) => (
                  <li key={i} className={m.role === 'user' ? 'flex justify-end' : ''}>
                    <p
                      className={`text-sm leading-relaxed break-words whitespace-pre-wrap ${hasSinhala(m.content) ? 'font-si' : ''} ${
                        m.role === 'user' ? 'max-w-[85%] rounded-2xl rounded-br-md bg-raised px-3.5 py-2' : 'text-fg'
                      }`}
                    >
                      {m.content || (busy && i === messages.length - 1 ? <span className="text-faint">Thinking…</span> : null)}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <form onSubmit={onSubmit} className="border-t border-line p-3">
            {error && <p className="mb-2 px-1 text-xs text-[#b42318] dark:text-[#f97066]">{error}</p>}
            <div className="flex items-end gap-2 rounded-xl border border-line bg-bg px-3 py-2 focus-within:border-line-strong focus-within:ring-2 focus-within:ring-accent/25">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKey}
                rows={1}
                maxLength={MAX_CHARS}
                placeholder="Ask a question"
                aria-label="Your question"
                className={`max-h-28 min-h-6 flex-1 resize-none bg-transparent py-0.5 text-sm outline-none focus-visible:outline-none placeholder:text-faint ${hasSinhala(input) ? 'font-si' : ''}`}
                style={{ fieldSizing: 'content' } as CSSProperties}
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                aria-label="Send"
                className="grid size-7 shrink-0 place-items-center rounded-lg bg-fg text-bg transition-opacity disabled:opacity-30"
              >
                <ArrowUp className="size-4" strokeWidth={1.75} />
              </button>
            </div>
            <p className="mt-2 flex justify-between px-1 text-[11px] text-faint">
              <span>
                Or email <a className="underline underline-offset-2 hover:text-muted" href={`mailto:${profile.email}`}>{profile.email}</a>
              </span>
              {input.length > MAX_CHARS - 100 && <span className="tabular-nums">{MAX_CHARS - input.length}</span>}
            </p>
          </form>
        </section>
      )}
    </>
  )
}
