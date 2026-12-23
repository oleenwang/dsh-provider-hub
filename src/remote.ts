/**
 * Host half of the provider hub Remote.
 *
 * The browser cannot read the provider registry itself — the registry lives in
 * the Host process, next to the provider plugins that registered themselves
 * into it — so the hub exposes it through the Typert Gateway: a
 * {@link TypertRemoteService} provides the receiver the Gateway resolves, and
 * the shared descriptors (`./hub-wire.ts`) are registered on the `typert`
 * registry so the Gateway claims the endpoints.
 *
 * The whole wiring rides an optional `ctx.inject(['typert'], ...)` fiber: a
 * profile without the web stack (no Typert registry, no Gateway) simply never
 * activates it, exactly like the `/commandcode` command rides `commands`.
 *
 * # The shared kit is an optional peer
 *
 * The hub depends on `dsh-provider-kit` only as an optional peer, and it
 * imports it LAZILY. A static import would make the whole plugin fail to load
 * in a profile that has no kit installed — the hub is useless there anyway
 * (there is no registry to read), but it must not take the profile down with
 * it. A missing kit therefore yields an empty snapshot and one informational
 * log line, never an exception.
 *
 * @module @oleenwang/dsh-provider-hub/remote
 */

import type { Context } from '@deepseek-ai/cordis'
import { TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import type { ProviderSnapshot, UsageRange, UsageSeries } from 'dsh-provider-kit'
// Type-only: the `providerHub` namespace of the browser's Remote surface.
import type {} from './shared/remote-namespace.js'
import {
  PROVIDER_HUB_HOST_CONTRIBUTION,
  PROVIDER_HUB_NAMESPACE,
  PROVIDER_HUB_NO_CONTRACT_VERSION,
  PROVIDER_HUB_SERVICE,
} from './hub-wire.js'

/**
 * The registry method surface this module uses. `Context['typert']` is typed
 * as the read-only `TypertRegistryContract`; contribution registration lives
 * on the concrete registry service, so the cast is spelled out once here.
 */
interface TypertContributionRegistry {
  register(contribution: {
    package: string
    face: 'host'
    schemas: unknown[]
    model: { services: unknown[]; events: unknown[]; objects: unknown[] }
    invocations: unknown[]
  }): () => void | Promise<void>
}

/** The shape of the shared kit this module uses. */
export type ProviderKitModule = typeof import('dsh-provider-kit')

let kitPromise: Promise<ProviderKitModule | undefined> | undefined

/**
 * Fetch the shared kit, or report that it is absent.
 *
 * The import is dynamic on purpose: the kit is an optional peer, so a static
 * import would make this plugin unloadable in a profile without it. The
 * result is cached, so a missing kit costs exactly one failed resolution.
 *
 * @returns the kit module, or `undefined` when it cannot be loaded.
 */
export async function loadProviderKit(): Promise<ProviderKitModule | undefined> {
  kitPromise ??= import('dsh-provider-kit').then(kit => kit as ProviderKitModule).catch(() => undefined)
  return kitPromise
}

/**
 * The Remote receiver: a Cordis service the Gateway resolves by key
 * (`providerHub`) and binds to the wire namespace (`providerHub`).
 *
 * The base class stamps the `typertRemote` binding the Gateway validates on
 * every dispatch; no decorators are needed because the descriptors are
 * registered explicitly (strict path) rather than discovered from source
 * markers.
 */
export class ProviderHubRemoteService extends TypertRemoteService {
  /** Whether the "the kit is missing" note was already logged. */
  private reportedMissingKit = false

  constructor(ctx: Context) {
    super(ctx, PROVIDER_HUB_SERVICE, { namespace: PROVIDER_HUB_NAMESPACE })
  }

  /**
   * Every provider registered in the process-wide registry, as one snapshot.
   *
   * The registry never rejects: a provider whose own method throws becomes a
   * `failed` entry carrying the message, so one broken provider never removes
   * the others from the hub panel.
   */
  async snapshot(): Promise<ProviderSnapshot> {
    const kit = await this.kit()
    if (!kit) return { contractVersion: PROVIDER_HUB_NO_CONTRACT_VERSION, entries: [] }
    return kit.providerRegistry().snapshot()
  }

  /**
   * The usage series of every provider for one inclusive date range.
   *
   * Failed providers contribute nothing here (the registry already reported
   * them in {@link ProviderHubRemoteService.snapshot}); the panel shows their
   * degraded card instead of a usage row.
   */
  async usage(range: UsageRange): Promise<UsageSeries[]> {
    const kit = await this.kit()
    if (!kit) return []
    const snapshot = await kit.providerRegistry().snapshot(range)
    return snapshot.entries.flatMap(entry => (entry.status === 'ok' ? entry.usage : []))
  }

  /**
   * The shared kit, loaded at runtime.
   *
   * A missing kit is a fact about the profile, not an error: it is reported
   * once, at information level, and the endpoints answer with an empty
   * result.
   */
  private async kit(): Promise<ProviderKitModule | undefined> {
    const kit = await loadProviderKit()
    if (kit === undefined && !this.reportedMissingKit) {
      this.reportedMissingKit = true
      this.ctx.logger.info(
        '@oleenwang/dsh-provider-hub: the shared provider kit is not installed; the provider hub shows no provider',
      )
    }
    return kit
  }
}

/**
 * Provide the hub service and register its Remote descriptor.
 *
 * The registry contribution is tied to this fiber's lifetime: the registry's
 * own `register()` effect would otherwise outlive the plugin.
 */
export function applyProviderHubRemote(ctx: Context): void {
  ctx.inject(['typert'], (remoteCtx) => {
    new ProviderHubRemoteService(remoteCtx)
    const registry = remoteCtx.typert as unknown as TypertContributionRegistry
    const unregister = registry.register(PROVIDER_HUB_HOST_CONTRIBUTION)
    // The registry's own effect would outlive this fiber; withdraw the
    // contribution when the plugin unloads.
    remoteCtx.effect(() => () => void unregister(), '@oleenwang/dsh-provider-hub: provider hub remote')
  })
}
