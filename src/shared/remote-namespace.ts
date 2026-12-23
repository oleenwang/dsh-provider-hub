/**
 * The wire surface of the provider hub, as the browser sees it.
 *
 * The Typert protocol keeps its namespace map in an empty interface that
 * every package extends by declaration merging. This module is that extension
 * point for the hub: it declares the `providerHub` namespace and the two
 * methods the Host publishes, so `ctx.remote.providerHub.snapshot()` and
 * `ctx.remote.providerHub.usage(range)` type-check in the browser and in the
 * Host alike.
 *
 * The payload types are the shared contract's own types (`dsh-provider-kit`),
 * never a copy of them: the hub carries facts, it does not interpret them.
 *
 * @module @oleenwang/dsh-provider-hub/shared/remote-namespace
 */

import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
import type { ProviderSnapshot, UsageRange, UsageSeries } from 'dsh-provider-kit'

declare module '@deepseek-ai/dsh-typert-protocol' {
  interface TypertRemoteNamespaceMap {
    providerHub: {
      /** Every provider registered in the Host's registry, one entry each. */
      snapshot(): Promise<RemoteResult<ProviderSnapshot>>
      /** The usage series of every provider for one inclusive date range. */
      usage(range: UsageRange): Promise<RemoteResult<UsageSeries[]>>
    }
  }
}
