// One-way copy of the CMS from Supabase Storage to Cloudflare R2, using the
// official Wrangler CLI (requires `npx wrangler login`). Safe to run several times:
// it only reads Supabase, overwrites R2 copies with identical bytes, and keeps a
// timestamped backup of the previous R2 content.json.
//
//   node --env-file=.env.local scripts/sync-supabase-to-r2.mjs
//
// - Photos       -> R2 "sabshots-media" (public, https://media.sabshots.com/<same key>)
// - content.json -> R2 "sabshots-data" (private), Supabase photo URLs rewritten
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtemp, writeFile, mkdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

const run = promisify(execFile)
const SUPA = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY
const BUCKET = 'sabshots'
const OLD_PREFIX = `${SUPA}/storage/v1/object/public/${BUCKET}/`
const NEW_PREFIX = 'https://media.sabshots.com/'
const DATA_KEYS = ['content.json', 'auth.json']

async function list(prefix) {
  const r = await fetch(`${SUPA}/storage/v1/object/list/${BUCKET}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${KEY}`, apikey: KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prefix, limit: 1000, offset: 0 }),
  })
  if (!r.ok) throw new Error(`list ${prefix}: HTTP ${r.status}`)
  const out = []
  for (const it of await r.json()) {
    const key = prefix ? `${prefix}/${it.name}` : it.name
    if (it.id === null) out.push(...(await list(key)))
    else out.push({ key, size: it.metadata?.size ?? 0, type: it.metadata?.mimetype || 'application/octet-stream' })
  }
  return out
}

async function download(key) {
  const r = await fetch(`${SUPA}/storage/v1/object/${BUCKET}/${key.split('/').map(encodeURIComponent).join('/')}`, {
    headers: { Authorization: `Bearer ${KEY}`, apikey: KEY },
  })
  if (!r.ok) throw new Error(`download ${key}: HTTP ${r.status}`)
  return Buffer.from(await r.arrayBuffer())
}

function wrangler(args) {
  return run('npx', ['wrangler', ...args], { maxBuffer: 64 * 1024 * 1024 })
}

async function r2Put(bucket, key, file, type, cacheControl) {
  await wrangler(['r2', 'object', 'put', `${bucket}/${key}`, '--file', file, '--content-type', type, '--cache-control', cacheControl, '--remote'])
}

async function r2GetText(bucket, key) {
  try {
    const { stdout } = await wrangler(['r2', 'object', 'get', `${bucket}/${key}`, '--pipe', '--remote'])
    return stdout
  } catch {
    return null
  }
}

const dir = await mkdtemp(path.join(tmpdir(), 'sabshots-sync-'))
try {
  const objects = await list('')
  const photos = objects.filter((o) => !DATA_KEYS.includes(o.key))
  let done = 0
  const queue = [...photos]
  async function worker() {
    for (let o = queue.shift(); o; o = queue.shift()) {
      const file = path.join(dir, o.key)
      await mkdir(path.dirname(file), { recursive: true })
      const bytes = await download(o.key)
      if (bytes.length !== o.size) throw new Error(`${o.key}: taille inattendue`)
      await writeFile(file, bytes)
      await r2Put('sabshots-media', o.key, file, o.type, 'public, max-age=31536000, immutable')
      done++
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
  console.log(`Photos copiées vers R2: ${done}/${photos.length}`)

  for (const key of DATA_KEYS) {
    if (!objects.some((x) => x.key === key)) {
      console.log(`${key}: absent de Supabase, ignoré.`)
      continue
    }
    let text = (await download(key)).toString('utf8')
    const rewritten = text.split(OLD_PREFIX).length - 1
    text = text.split(OLD_PREFIX).join(NEW_PREFIX)
    JSON.parse(text) // never write broken JSON
    if (text.includes('supabase.co')) throw new Error(`${key}: il reste une URL Supabase`)
    const previous = await r2GetText('sabshots-data', key)
    if (previous) {
      const bak = path.join(dir, `backup-${key}`)
      await writeFile(bak, previous)
      await r2Put('sabshots-data', `backups/${key.replace('.json', '')}-${Date.now()}.json`, bak, 'application/json', 'no-store')
    }
    const file = path.join(dir, key)
    await writeFile(file, text)
    await r2Put('sabshots-data', key, file, 'application/json', 'no-store')
    console.log(`${key}: copié dans R2 (${rewritten} URLs réécrites vers media.sabshots.com).`)
  }
} finally {
  await rm(dir, { recursive: true, force: true })
}
