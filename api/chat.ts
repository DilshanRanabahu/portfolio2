// The chat endpoint. Every request passes these checks before Claude is called:
// same origin -> bot check -> valid session token -> input limits -> rate limits.
// The reply streams back as plain text.

import Anthropic from '@anthropic-ai/sdk'
import { checkBotId } from 'botid/server'
import { buildSystem } from './_lib/knowledge.js'
import { checkLimits, LIMITS, sameOrigin, verifySession, visitorKey } from './_lib/guard.js'

const MODEL = process.env.CHAT_MODEL || 'claude-haiku-5-5'
const HISTORY = 8 // messages sent to Claude; older ones are dropped
const MAX_TOKENS = 600

const fail = (status: number, error: string) => Response.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } })

type Incoming = { role: 'user' | 'assistant'; content: string }

/** Validates the conversation the browser sent. Returns null when anything is off. */
function parseMessages(value: unknown): Anthropic.MessageParam[] | 'too-long' | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 2 * LIMITS.perSession) return null
  const msgs: Incoming[] = []
  for (const m of value) {
    if (!m || typeof m !== 'object') return null
    const { role, content } = m as Record<string, unknown>
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') return null
    const text = content.trim()
    if (!text) return null
    if (role === 'user' && text.length > LIMITS.maxChars) return 'too-long'
    msgs.push({ role, content: text.slice(0, 2000) })
  }
  // Alternating turns, starting and ending with the visitor.
  if (msgs.some((m, i) => m.role !== (i % 2 === 0 ? 'user' : 'assistant'))) return null
  if (msgs[msgs.length - 1].role !== 'user') return null

  let recent = msgs.slice(-HISTORY)
  if (recent[0].role !== 'user') recent = recent.slice(1)
  return recent
}

let client: Anthropic | null = null

export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, 'Forbidden')
  if (!process.env.ANTHROPIC_API_KEY) return fail(503, "The chat isn't set up yet.")

  const verification = await checkBotId()
  if (verification.isBot) return fail(403, 'Access denied')

  let body: { token?: unknown; messages?: unknown }
  try {
    const raw = await req.text()
    if (raw.length > 40_000) return fail(413, 'Message too long')
    body = JSON.parse(raw)
  } catch {
    return fail(400, 'Bad request')
  }

  const sessionId = verifySession(body.token)
  if (!sessionId) return fail(401, 'Session expired')

  const messages = parseMessages(body.messages)
  if (messages === 'too-long') return fail(400, `Messages can be up to ${LIMITS.maxChars} characters.`)
  if (!messages) return fail(400, 'Invalid conversation. Start a new chat.')

  const verdict = await checkLimits(visitorKey(req), sessionId)
  if (!verdict.ok) return fail(verdict.status, verdict.message)

  const { rules, profileText } = await buildSystem()
  client ??= new Anthropic()

  const stream = client.messages.stream({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    // Short factual answers: Haiku runs fastest and cheapest without thinking.
    ...(MODEL.startsWith('claude-haiku') ? { thinking: { type: 'disabled' as const } } : {}),
    output_config: { effort: 'low' },
    system: [
      { type: 'text', text: rules },
      { type: 'text', text: profileText, cache_control: { type: 'ephemeral' } },
    ],
    messages,
  })

  const encoder = new TextEncoder()
  const body$ = new ReadableStream<Uint8Array>({
    async start(controller) {
      let wrote = false
      try {
        for await (const event of stream) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
            wrote = true
            controller.enqueue(encoder.encode(event.delta.text))
          }
        }
        const final = await stream.finalMessage()
        if (final.stop_reason === 'refusal' || !wrote) {
          controller.enqueue(encoder.encode(wrote ? '' : "Sorry, I can't help with that. Ask me about Dilshan's projects or experience."))
        }
      } catch (err) {
        if (err instanceof Anthropic.RateLimitError) console.error('[chat] Anthropic rate limit')
        else if (err instanceof Anthropic.APIError) console.error(`[chat] Anthropic API error ${err.status}: ${err.message}`)
        else console.error('[chat] stream failed', err)
        controller.enqueue(encoder.encode(wrote ? '\n\n(The answer was cut off.)' : 'Something went wrong on my side. Please try again, or email Dilshan.'))
      } finally {
        controller.close()
      }
    },
    cancel() {
      stream.abort()
    },
  })

  return new Response(body$, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  })
}
