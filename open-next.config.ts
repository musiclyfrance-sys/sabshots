import { defineCloudflareConfig } from '@opennextjs/cloudflare'
import r2IncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache'
import { withRegionalCache } from '@opennextjs/cloudflare/overrides/incremental-cache/regional-cache'
import d1NextTagCache from '@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache'

// Pages are rebuilt only when the admin saves (revalidatePath) or when the site is
// deployed: no page carries a time-based lifetime anymore. The background
// revalidation queue is therefore never needed. The previous memory queue sent a
// request to the site itself, which waited behind the edge cache lock held by the
// very request being served, and every page then hung for the 10 second timeout.
const disabledQueue = {
  name: 'disabled-queue',
  send: async (message: { MessageBody: { url: string } }) => {
    console.warn('revalidation queue called unexpectedly for', message.MessageBody.url)
  },
}

// Pages live in R2 (with a per-region cache in front); revalidatePath() marks are
// tracked in D1 and take effect on the next request for the page.
export default defineCloudflareConfig({
  incrementalCache: withRegionalCache(r2IncrementalCache, { mode: 'long-lived' }),
  tagCache: d1NextTagCache,
  queue: disabledQueue,
  enableCacheInterception: true,
})
