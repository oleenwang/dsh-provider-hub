import assert from 'node:assert/strict'
import test from 'node:test'

import { createHubStore, rangeOf } from '../src/client/store.js'

/** A snapshot with no providers. */
const EMPTY_SNAPSHOT = { contractVersion: 1, entries: [] }

/** A snapshot with one healthy provider. */
const ONE_SNAPSHOT = {
  contractVersion: 1,
  entries: [
    {
      status: 'ok' as const,
      providerId: 'p1',
      identity: { id: 'p1', title: 'Provider One' },
      accounts: [],
      quota: [],
      usage: [],
      catalog: [],
    },
  ],
}

/** Let the microtask queue drain. */
async function tick(): Promise<void> {
  await new Promise<void>(done => setTimeout(done, 0))
}

test('rangeOf covers one, seven and thirty days inclusively', () => {
  const now = Date.parse('2026-03-15T12:00:00.000Z')
  assert.deepEqual(rangeOf('today', now), { from: '2026-03-15', to: '2026-03-15' })
  assert.deepEqual(rangeOf('7d', now), { from: '2026-03-09', to: '2026-03-15' })
  assert.deepEqual(rangeOf('30d', now), { from: '2026-02-14', to: '2026-03-15' })
})

test('a store starts idle and empty', () => {
  const store = createHubStore({ read: async () => ({ snapshot: EMPTY_SNAPSHOT, usage: [] }) })
  const state = store.getState()
  assert.equal(state.status, 'idle')
  assert.equal(state.snapshot, undefined)
  assert.deepEqual(state.usage, [])
  assert.equal(state.range, '7d')
  store.dispose()
})

test('a successful read publishes the snapshot and the usage', async () => {
  const store = createHubStore({
    read: async () => ({ snapshot: ONE_SNAPSHOT, usage: [{ providerId: 'p1', currency: 'USD', points: [] }] }),
  })
  store.refresh()
  await tick()
  const state = store.getState()
  assert.equal(state.status, 'ready')
  assert.equal(state.snapshot?.entries.length, 1)
  assert.equal(state.usage.length, 1)
  store.dispose()
})

test('a failed read records the error and keeps the previous snapshot', async () => {
  let fail = false
  const store = createHubStore({
    read: async () => {
      if (fail) throw new Error('remote exploded')
      return { snapshot: ONE_SNAPSHOT, usage: [] }
    },
  })
  store.refresh()
  await tick()
  assert.equal(store.getState().status, 'ready')
  fail = true
  store.refresh()
  await tick()
  const state = store.getState()
  assert.equal(state.status, 'error')
  assert.equal(state.error, 'remote exploded')
  assert.equal(state.snapshot?.entries.length, 1, 'the previous snapshot survives a failed read')
  store.dispose()
})

test('a read in flight is never run concurrently', async () => {
  let calls = 0
  let running = 0
  let maxRunning = 0
  const store = createHubStore({
    read: async () => {
      calls += 1
      running += 1
      maxRunning = Math.max(maxRunning, running)
      await tick()
      running -= 1
      return { snapshot: EMPTY_SNAPSHOT, usage: [] }
    },
  })
  store.refresh()
  store.refresh()
  store.refresh()
  await tick()
  await tick()
  await tick()
  assert.equal(maxRunning, 1)
  assert.ok(calls <= 2, `the pending refresh is served by one follow-up read, got ${calls}`)
  store.dispose()
})

test('changing the range publishes it and triggers a read', async () => {
  const ranges: string[] = []
  const store = createHubStore({
    read: async range => {
      ranges.push(range.from)
      return { snapshot: EMPTY_SNAPSHOT, usage: [] }
    },
  })
  store.setRange('today')
  await tick()
  assert.equal(store.getState().range, 'today')
  assert.equal(ranges.length, 1)
  store.dispose()
})

test('setting the same range does not trigger a read', async () => {
  let calls = 0
  const store = createHubStore({
    read: async () => {
      calls += 1
      return { snapshot: EMPTY_SNAPSHOT, usage: [] }
    },
  })
  store.setRange('7d')
  await tick()
  assert.equal(calls, 0)
  store.dispose()
})

test('a disposed store drops a late read', async () => {
  let calls = 0
  const store = createHubStore({
    read: async () => {
      calls += 1
      await tick()
      return { snapshot: ONE_SNAPSHOT, usage: [] }
    },
  })
  store.refresh()
  store.dispose()
  await tick()
  await tick()
  assert.equal(store.getState().snapshot, undefined, 'the late read is dropped')
  assert.notEqual(store.getState().status, 'ready', 'a disposed store never reports a result')
  store.refresh()
  await tick()
  assert.equal(calls, 1, 'a disposed store never reads again')
})

test('subscribers are notified on every publish and can unsubscribe', async () => {
  const store = createHubStore({ read: async () => ({ snapshot: EMPTY_SNAPSHOT, usage: [] }) })
  let notifications = 0
  const unsubscribe = store.subscribe(() => { notifications += 1 })
  store.refresh()
  await tick()
  assert.ok(notifications >= 2, 'the loading state and the result both notify')
  const seen = notifications
  unsubscribe()
  store.refresh()
  await tick()
  assert.equal(notifications, seen, 'an unsubscribed listener is not notified')
  store.dispose()
})
