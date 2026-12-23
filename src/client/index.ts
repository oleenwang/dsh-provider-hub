/**
 * The Web half of the provider hub.
 *
 * This module is the browser's entry point: it mounts the hub's Remote
 * contribution, reads the registry through it and registers the settings
 * section that renders the panel.
 *
 * # Contracts
 *
 * 1. The hub mounts its Remote contribution before any read: a read issued
 *    before the mount finished would ask a namespace that does not exist yet.
 * 2. The store owns the polling; the section only renders what the store
 *    holds. The section never calls the Remote directly.
 * 3. A failed read is reported through the store, never as an unhandled
 *    rejection: a Remote hiccup must not take the settings page down.
 * 4. The hub imports NO provider package: it reads the shared registry, and
 *    the shared registry is the only thing it knows about.
 *
 * @module @oleenwang/dsh-provider-hub/client
 */

import type { Context } from '@deepseek-ai/cordis'
import type { TypertClientRemote } from '@deepseek-ai/dsh-typert-protocol'
// Type-only: the `slots` and `locale` seats of the plugin context, the
// `settings.section` slot contract, and the `providerHub` namespace of the
// browser's Remote surface.
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import type {} from '../shared/remote-namespace.js'
import { PROVIDER_HUB_CLIENT_CONTRIBUTION } from '../hub-wire.js'
import { en, PROVIDER_HUB_LOCALE_NS, zh } from './i18n.js'
import { createHubStore } from './store.js'
import { ProviderHubSection, type HubSectionTranslate } from './section.js'

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface LocaleNamespaceMap {
    'settings.provider-hub': keyof typeof en
  }
}

/** The id of the hub's settings section. */
export const PROVIDER_HUB_SECTION_ID = 'provider-hub'

/** The services this half needs before it can render anything. */
export const inject = ['slots', 'locale', 'remote']

/**
 * The Remote face this half talks to.
 *
 * The Gateway's own client type lives in a package the hub does not depend on
 * (the Gateway is the Host's carrier, not the hub's contract), so the hub
 * declares the protocol's client face instead: `TypertClientRemote` is the
 * surface the Gateway implements, and the `providerHub` namespace on it is
 * this package's own declaration.
 */
type HubRemote = TypertClientRemote

/**
 * Install the Web half of the hub.
 *
 * @param ctx - the plugin context.
 */
export function apply(ctx: Context): void {
  const remote = (ctx as unknown as { remote: HubRemote }).remote
  ctx.effect(
    () => ctx.locale.register(PROVIDER_HUB_LOCALE_NS, { zh, en }),
    '@oleenwang/dsh-provider-hub: copy dictionaries',
  )
  const mounted = remote.$mount(PROVIDER_HUB_CLIENT_CONTRIBUTION)
  ctx.effect(async () => await mounted, '@oleenwang/dsh-provider-hub: remote contribution')
  ctx.effect(() => {
    const store = createHubStore({
      read: async range => {
        await mounted
        const [snapshot, usage] = await Promise.all([
          remote.providerHub.snapshot(),
          remote.providerHub.usage(range),
        ])
        if (!snapshot.ok) throw snapshot.error
        if (!usage.ok) throw usage.error
        return { snapshot: snapshot.value, usage: usage.value }
      },
    })
    const t = ctx.locale.bind(PROVIDER_HUB_LOCALE_NS) as unknown as HubSectionTranslate
    const dispose = ctx.slots.inject('settings.section', () => ctx.slots.register({
      name: 'settings.section',
      id: PROVIDER_HUB_SECTION_ID,
      order: 30,
      label: () => t('nav'),
      inject: () => ({ t, store }),
    }, ProviderHubSection))
    store.refresh()
    return () => {
      dispose()
      store.dispose()
    }
  }, '@oleenwang/dsh-provider-hub: settings section')
}
