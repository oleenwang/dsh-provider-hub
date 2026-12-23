/**
 * `@oleenwang/dsh-provider-hub` — the shared UI shell of the DSH provider ecosystem.
 *
 * The hub is the L2 layer: it reads the protocol-neutral registry of
 * `dsh-provider-kit` and shows every provider that registered itself in one
 * page. It knows NO upstream — no endpoint, no header, no price table — and it
 * imports NO provider package, so a profile can install it without installing
 * any provider, and a provider can be added without touching the hub.
 *
 * The Host half publishes the registry through a Typert Remote; the Web half
 * (`./client/index.ts`) renders it with the kit's own components.
 *
 * @module @oleenwang/dsh-provider-hub
 */

import type { Context } from '@deepseek-ai/cordis'
import { applyProviderHubRemote } from './remote.js'

/**
 * Install the Host half of the hub.
 *
 * The whole body is optional: without a Typert registry there is no browser
 * to serve, and the hub simply stays silent.
 *
 * @param ctx - the plugin context.
 */
export function apply(ctx: Context): void {
  applyProviderHubRemote(ctx)
}

export {
  PROVIDER_HUB_CLIENT_CONTRIBUTION,
  PROVIDER_HUB_HOST_CONTRIBUTION,
  PROVIDER_HUB_INVOCATIONS,
  PROVIDER_HUB_NAMESPACE,
  PROVIDER_HUB_NO_CONTRACT_VERSION,
  PROVIDER_HUB_PACKAGE,
  PROVIDER_HUB_SERVICE,
  PROVIDER_HUB_SNAPSHOT_DESCRIPTOR,
  PROVIDER_HUB_USAGE_DESCRIPTOR,
} from './hub-wire.js'

export { ProviderHubRemoteService, applyProviderHubRemote, loadProviderKit } from './remote.js'
export type { ProviderKitModule } from './remote.js'
