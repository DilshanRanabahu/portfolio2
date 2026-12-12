// Issues a short-lived signed token. The chat endpoint accepts only requests
// that carry one, so scripts that call the API directly without loading the
// site are turned away.

import { checkBotId } from 'botid/server'
import { issueSession, sameOrigin } from './_lib/guard.js'

export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return Response.json({ error: 'Forbidden' }, { status: 403 })
  if (!process.env.ANTHROPIC_API_KEY) return Response.json({ error: "The chat isn't set up yet." }, { status: 503 })

  const verification = await checkBotId()
  if (verification.isBot) return Response.json({ error: 'Access denied' }, { status: 403 })

  return Response.json(issueSession(), { headers: { 'Cache-Control': 'no-store' } })
}
