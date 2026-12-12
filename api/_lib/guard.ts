// Abuse protection for the chat API: origin check, signed session tokens,
// per-IP / per-session / site-wide limits. Upstash Redis keeps the counts.
// Without Redis configured, limits fall back to memory (per server instance),
// which is weaker but keeps the chat usable while setting up.

import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

export const LIMITS = {
  perMinute: 10, // messages per IP per minute
  perDay: 40, // messages per IP per day
  perSession: 20, // messages per session token
  siteDay: 500, // messages per day for the whole site
  sessionMinutes: 30,
  maxChars: 500, // longest visitor message
}

const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL
const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN
const redis = url && token ? new Redis({ url, token }) : null
if (!redis) console.warn('[chat] Upstash Redis is not configured; using in-memory limits')

const ephemeralCache = new Map<string, number>()
const memory = new Map<string, number>()

const limiter = (prefix: string, limiterFn: ReturnType<typeof Ratelimit.slidingWindow>) =>
  redis ? new Ratelimit({ redis, limiter: limiterFn, prefix, ephemeralCache }) : null

const perMinute = limiter('chat:ip:min', Ratelimit.slidingWindow(LIMITS.perMinute, '1 m'))
const perDay = limiter('chat:ip:day', Ratelimit.fixedWindow(LIMITS.perDay, '1 d'))

/** Increments a counter that expires after `ttl` seconds and returns the new value. */
async function bump(key: string, ttl: number): Promise<number> {
  if (redis) {
    const n = await redis.incr(key)
    if (n === 1) await redis.expire(key, ttl)
    return n
  }
  const n = (memory.get(key) ?? 0) + 1
  memory.set(key, n)
  setTimeout(() => memory.delete(key), ttl * 1000).unref?.()
  return n
}

function secret(): string {
  const s = process.env.SESSION_SECRET
  if (s) return s
  const k = process.env.ANTHROPIC_API_KEY
  if (!k) throw new Error('No secret available')
  // Derived, never sent anywhere: lets the chat work without a second variable.
  return createHash('sha256').update('session-secret:' + k).digest('hex')
}

const sign = (payload: string) => createHmac('sha256', secret()).update(payload).digest('base64url')

export function issueSession(): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + LIMITS.sessionMinutes * 60_000
  const payload = `${expiresAt}.${randomBytes(12).toString('base64url')}`
  return { token: `${payload}.${sign(payload)}`, expiresAt }
}

/** Returns the session id when the token is genuine and unexpired. */
export function verifySession(tokenValue: unknown): string | null {
  if (typeof tokenValue !== 'string' || tokenValue.length > 200) return null
  const parts = tokenValue.split('.')
  if (parts.length !== 3) return null
  const [exp, id, mac] = parts
  const expected = Buffer.from(sign(`${exp}.${id}`))
  const given = Buffer.from(mac)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null
  if (!(Number(exp) > Date.now())) return null
  return id
}

/** Visitor IP, hashed so raw addresses are never stored. Vercel overwrites x-forwarded-for. */
export function visitorKey(req: Request): string {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown'
  return createHmac('sha256', secret()).update('ip:' + ip).digest('base64url').slice(0, 22)
}

/** Only accept browser requests coming from this site. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin')
  if (!origin) return false
  try {
    const o = new URL(origin)
    const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? new URL(req.url).host
    return o.host === host || o.hostname === 'localhost' || o.hostname === '127.0.0.1'
  } catch {
    return false
  }
}

export type Verdict = { ok: true } | { ok: false; status: number; message: string }

const busy = (message: string): Verdict => ({ ok: false, status: 429, message })

/** Checks every limit for one message. Order: cheapest and most specific first. */
export async function checkLimits(ip: string, sessionId: string): Promise<Verdict> {
  if (perMinute && perDay) {
    const [m, d] = await Promise.all([perMinute.limit(ip), perDay.limit(ip)])
    if (!m.success) return busy("You're sending messages quickly. Please wait a minute and try again.")
    if (!d.success) return busy("You've reached today's message limit. Please email Dilshan for anything else.")
  } else {
    const minute = Math.floor(Date.now() / 60_000)
    const day = new Date().toISOString().slice(0, 10)
    if ((await bump(`chat:ip:min:${ip}:${minute}`, 60)) > LIMITS.perMinute)
      return busy("You're sending messages quickly. Please wait a minute and try again.")
    if ((await bump(`chat:ip:day:${ip}:${day}`, 86_400)) > LIMITS.perDay)
      return busy("You've reached today's message limit. Please email Dilshan for anything else.")
  }

  if ((await bump(`chat:session:${sessionId}`, LIMITS.sessionMinutes * 60)) > LIMITS.perSession)
    return busy('This conversation has reached its limit. Refresh the page to start a new one.')

  const today = new Date().toISOString().slice(0, 10)
  if ((await bump(`chat:site:${today}`, 2 * 86_400)) > LIMITS.siteDay)
    return busy('The chat is resting for today. Please email Dilshan instead.')

  return { ok: true }
}
