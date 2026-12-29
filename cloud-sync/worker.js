// poi cloud sync: a Cloudflare Worker keeping one JSON document per key in D1.
// Bindings: `DB` (D1 database) and `SYNC_TOKEN` (secret). See README.md.

const MAX_BYTES = 1_000_000

const headers = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
  'Cache-Control': 'no-store',
}

const reply = (status, body) => new Response(JSON.stringify(body), { status, headers })

// compare digests, so the time taken tells nothing about the token
const digest = async (text) =>
  new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))

const authorized = async (request, token) => {
  if (!token) return false
  const given = await digest(request.headers.get('Authorization') ?? '')
  const expected = await digest(`Bearer ${token}`)
  return expected.reduce((diff, byte, i) => diff | (byte ^ given[i]), 0) === 0
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    if (!(await authorized(request, env.SYNC_TOKEN))) return reply(401, { error: 'unauthorized' })

    await env.DB.prepare(
      'CREATE TABLE IF NOT EXISTS docs (key TEXT PRIMARY KEY, rev INTEGER NOT NULL, updated_at INTEGER NOT NULL, data TEXT NOT NULL)',
    ).run()

    const { pathname } = new URL(request.url)

    // one list as a plain file, from whichever admiral was sent last
    const csv = pathname.match(/^\/csv\/(ships|equips|quests|useitems)\.csv$/)
    if (csv && request.method === 'GET') {
      const row = await env.DB.prepare(
        "SELECT updated_at, data FROM docs WHERE key LIKE '%/csv' ORDER BY updated_at DESC LIMIT 1",
      ).first()
      const text = row && JSON.parse(row.data)[csv[1]]
      if (!text) return reply(404, { error: 'not found' })
      return new Response(text, {
        headers: {
          ...headers,
          'Content-Type': 'text/csv; charset=utf-8',
          'Last-Modified': new Date(row.updated_at).toUTCString(),
        },
      })
    }

    const match = pathname.match(/^\/v1\/(\d+)\/(quests|resources|logs|exp|csv)$/)
    if (!match) return reply(404, { error: 'not found' })
    const key = `${match[1]}/${match[2]}`

    if (request.method === 'GET') {
      const row = await env.DB.prepare('SELECT rev, updated_at, data FROM docs WHERE key = ?')
        .bind(key)
        .first()
      // an empty slot is an answer, not an error
      if (!row) return reply(200, { rev: 0 })
      return reply(200, { rev: row.rev, updatedAt: row.updated_at, data: JSON.parse(row.data) })
    }

    if (request.method !== 'PUT') return reply(405, { error: 'method not allowed' })

    const text = await request.text()
    if (text.length > MAX_BYTES) return reply(413, { error: 'too large' })
    let body
    try {
      body = JSON.parse(text)
    } catch {
      return reply(400, { error: 'not JSON' })
    }
    const { baseRev, updatedAt, data } = body ?? {}
    if (!Number.isInteger(baseRev) || !Number.isFinite(updatedAt) || typeof data !== 'object') {
      return reply(400, { error: 'bad request' })
    }

    // one statement each, so two writers cannot both win
    const statement =
      baseRev === 0
        ? env.DB.prepare(
            'INSERT INTO docs (key, rev, updated_at, data) VALUES (?, 1, ?, ?) ON CONFLICT (key) DO NOTHING',
          ).bind(key, updatedAt, JSON.stringify(data))
        : env.DB.prepare(
            'UPDATE docs SET rev = rev + 1, updated_at = ?, data = ? WHERE key = ? AND rev = ?',
          ).bind(updatedAt, JSON.stringify(data), key, baseRev)
    const { meta } = await statement.run()
    if (!meta.changes) return reply(409, { error: 'conflict' })
    return reply(200, { rev: baseRev + 1 })
  },
}
