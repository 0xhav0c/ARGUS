/**
 * Custom feed persistence regression tests.
 *
 * User-added feeds (Settings > Add Feed) get ids of the form
 * `custom-<uuid>` and are stored in the feeds table, but no built-in
 * provider registers them. FeedAggregator.initialize() collects only
 * provider feed ids and passes them to
 * CacheManager.disableStaleFeedIds(), which deleted every stored feed
 * not in that set — so every custom feed vanished on restart.
 *
 * These are source-check tests, matching v106-security.test.ts style,
 * because CacheManager/FeedAggregator pull in the Electron database
 * layer and cannot be unit-instantiated here.
 */
import { describe, it, expect } from 'vitest'
import * as fs from 'fs'
import * as path from 'path'

const SRC = path.resolve(__dirname, '..')

function readSrc(rel: string): string {
  return fs.readFileSync(path.join(SRC, rel), 'utf-8')
}

describe('Custom feeds survive restart', () => {
  const cacheManager = readSrc('main/services/cache-manager.ts')
  const feedsIpc = readSrc('main/ipc/feeds.ts')

  it('add-feed assigns custom- prefixed ids', () => {
    expect(feedsIpc).toContain('id: `custom-${randomUUID()}`')
  })

  it('disableStaleFeedIds exempts custom feeds in the SQLite path', () => {
    expect(cacheManager).toMatch(
      /rows\.filter\(r => !activeIds\.has\(r\.id\) && !isCustomFeed\(r\.id\)\)/
    )
  })

  it('disableStaleFeedIds exempts custom feeds in the fallback path', () => {
    expect(cacheManager).toMatch(
      /if \(!activeIds\.has\(id\) && !isCustomFeed\(id\)\) store\.feeds\.delete\(id\)/
    )
  })

  it('custom-feed detection is the custom- id prefix', () => {
    expect(cacheManager).toMatch(/id\.startsWith\('custom-'\)/)
  })

  it('stale built-in feeds are still deleted', () => {
    // The cleanup itself must remain: only the custom exemption is new.
    expect(cacheManager).toContain("DELETE FROM feeds WHERE id = ?")
    expect(cacheManager).toContain('stale feeds from database')
  })
})

describe('Persisted custom feeds keep SSRF protection', () => {
  const feedAggregator = readSrc('main/services/feed-aggregator.ts')
  const feedsIpc = readSrc('main/ipc/feeds.ts')

  it('add-feed and update-feed still validate URLs with isSafeUrl', () => {
    const checks = feedsIpc.match(/isSafeUrl\(url\)/g) ?? []
    expect(checks.length).toBeGreaterThanOrEqual(2)
  })

  it('fetchFeed re-validates custom feed URLs at fetch time', () => {
    expect(feedAggregator).toContain("import { isSafeUrl } from '../utils/url-safety'")
    expect(feedAggregator).toMatch(
      /feed\.id\.startsWith\('custom-'\) && !isSafeUrl\(feed\.url\)/
    )
  })
})
