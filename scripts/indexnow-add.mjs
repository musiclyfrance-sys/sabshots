// Adds pages to the IndexNow waiting list after a publication made outside the admin
// (an article written straight to R2, a text changed in the code). A save in the admin
// does it by itself. The Worker's hourly job, at minute 17, then tells Bing and the
// other search engines. Run it once the pages are online, from the folder used to
// publish (where Wrangler works):
//
//   node scripts/indexnow-add.mjs /blog/my-article /blog /
//
// Not while someone saves in the admin: a save that lands between the read and the
// write below drops out of the list, and the final check cannot see it.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { INDEXNOW_HOST, INDEXNOW_PENDING_KEY, isPublicUrl } from '../src/lib/indexnow-queue.ts'

const urls = process.argv.slice(2).map((page) => `https://${INDEXNOW_HOST}${page}`)
if (urls.length === 0) throw new Error('usage: node scripts/indexnow-add.mjs /blog/my-article /blog /')
for (const url of urls) {
  if (!isPublicUrl(url)) throw new Error(`${url} is not a public page`)
  const { status } = await fetch(url, { redirect: 'manual' })
  if (status !== 200) throw new Error(`${url} answers ${status}, publish it first`)
}

const file = path.join(mkdtempSync(path.join(tmpdir(), 'indexnow-')), 'pending.json')
const r2 = (action, ...options) =>
  execFileSync(
    'npx',
    ['wrangler', 'r2', 'object', action, `sabshots-data/${INDEXNOW_PENDING_KEY}`, '--remote', '--file', file, ...options],
    { timeout: 60_000 }
  )

r2('get')
const pending = JSON.parse(readFileSync(file, 'utf8'))
const now = new Date().toISOString()
for (const url of urls) pending[url] = now
const wanted = JSON.stringify(pending)
writeFileSync(file, wanted)
r2('put', '--content-type', 'application/json', '--cache-control', 'no-store')
r2('get')
if (readFileSync(file, 'utf8') !== wanted) throw new Error('the waiting list changed in the meantime, run this again')
console.log(`${Object.keys(pending).length} page(s) waiting for the next minute 17, at least 10 minutes from now`)
