/**
 * The browser's view of the provider registry.
 *
 * The hub reads the registry through the Host's Remote endpoints, so the
 * browser owns the polling and the error handling, and the page renders
 * whatever the last read produced. This module is that state: a tiny store
 * with no framework dependency, so the panel can subscribe to it with
 * `useSyncExternalStore`.
 *
 * # Contracts
 *
 * 1. `refresh()` never throws and never rejects: a failed read leaves the
 *    previous snapshot in place and records the error message, so a transient
 *    Remote hiccup does not blank the page.
 * 2. At most one read is in flight; a refresh requested while a read runs is
 *    folded into the running one.
 * 3. `dispose()` stops the store: a late read that resolves afterwards is
 *    dropped instead of resurrecting a disposed page.
 *
 * @module @oleenwang/dsh-provider-hub/client/store
 */

import type { ProviderSnapshot, UsageRange, UsageSeries } from 'dsh-provider-kit'

/** The ranges the hub can report usage for. */
export type HubRange = 'today' | '7d' | '30d'

/** The state the page renders. */
export interface HubState {
  /** Whether a read is running, has never run, has succeeded or has failed. */
  status: 'idle' | 'loading' | 'ready' | 'error'
  /** The last successful snapshot, kept across failed reads. */
  snapshot: ProviderSnapshot | undefined
  /** The usage series of the last successful read. */
  usage: UsageSeries[]
  /** The message of the last failed read. */
  error: string | undefined
  /** The range the usage series belongs to. */
  range: HubRange
}

/** What one read returns. */
export interface HubReadResult {
  /** The registry snapshot. */
  snapshot: ProviderSnapshot
  /** The usage series of every provider for the requested range. */
  usage: UsageSeries[]
}

/** The store the page subscribes to. */
export interface HubStore {
  /** The current state. */
  getState(): HubState
  /** Subscribe to state changes; returns the unsubscriber. */
  subscribe(listener: () => void): () => void
  /** Ask for a fresh read. */
  refresh(): void
  /** Change the usage range; triggers a fresh read. */
  setRange(range: HubRange): void
  /** Stop the store. */
  dispose(): void
}

const DAY_MS = 86_400_000

/**
 * The inclusive date range of one hub range.
 *
 * @param range - the selected range.
 * @param now - the current time in milliseconds.
 * @returns the inclusive ISO date bounds.
 */
export function rangeOf(range: HubRange, now: number = Date.now()): UsageRange {
  const days = range === 'today' ? 1 : range === '7d' ? 7 : 30
  const end = new Date(now)
  const start = new Date(now - (days - 1) * DAY_MS)
  return { from: isoDate(start), to: isoDate(end) }
}

/** One date as `YYYY-MM-DD` in UTC. */
function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10)
}

/**
 * Create the store.
 *
 * @param options.read - performs one read for a range; it must not throw for
 *   an expected failure but may throw to be reported as an error state.
 * @param options.initialRange - the range the store starts with.
 */
export function createHubStore(options: {
  read(range: UsageRange): Promise<HubReadResult>
  initialRange?: HubRange
}): HubStore {
  let state: HubState = {
    status: 'idle',
    snapshot: undefined,
    usage: [],
    error: undefined,
    range: options.initialRange ?? '7d',
  }
  const listeners = new Set<() => void>()
  let running = false
  let pending = false
  let disposed = false

  const publish = (next: Partial<HubState>): void => {
    state = { ...state, ...next }
    for (const listener of [...listeners]) listener()
  }

  const run = async (): Promise<void> => {
    if (disposed) return
    if (running) {
      pending = true
      return
    }
    running = true
    publish({ status: 'loading' })
    try {
      const result = await options.read(rangeOf(state.range))
      if (disposed) return
      publish({
        status: 'ready',
        snapshot: result.snapshot,
        usage: result.usage,
        error: undefined,
      })
    } catch (error) {
      if (disposed) return
      publish({
        status: 'error',
        error: error instanceof Error ? error.message : String(error),
      })
    } finally {
      running = false
      if (pending) {
        pending = false
        void run()
      }
    }
  }

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    refresh() {
      if (disposed) return
      void run()
    },
    setRange(range) {
      if (disposed || range === state.range) return
      publish({ range })
      void run()
    },
    dispose() {
      disposed = true
      listeners.clear()
    },
  }
}
