/**
 * Wire facts of the provider hub Remote (`providerHub/snapshot`,
 * `providerHub/usage`).
 *
 * The hub is the L2 layer of the provider ecosystem: it knows the shared
 * provider contract (`dsh-provider-kit`) and nothing about any concrete
 * upstream. Both halves of this package therefore speak the same neutral
 * vocabulary, and the descriptors below are the ONLY place where the hub's
 * endpoint names are written down — the Host half registers them, the Client
 * half mounts them, and both read them from here so the two can never drift.
 *
 * The payload is plain JSON on purpose: a provider snapshot is a small
 * document of already-normalized facts (accounts, quota windows, usage
 * points, catalog entries), so the wire carries the contract verbatim and no
 * provider-specific codec has to be taught to the carrier.
 *
 * @module @oleenwang/dsh-provider-hub/wire
 */

import type { InvocationDescriptor, TypertRemoteContribution } from '@deepseek-ai/dsh-typert-protocol'

/** The npm package that owns the hub's Remote methods. */
export const PROVIDER_HUB_PACKAGE = '@oleenwang/dsh-provider-hub'

/**
 * The contract revision reported when no snapshot could be taken.
 *
 * The shared kit publishes the revision it implements; the hub cannot know it
 * without the kit, and a hub without the kit has no providers to report. `0`
 * therefore means "no contract revision was observed", which is a fact the
 * browser can render honestly ("the shared kit is not installed") instead of
 * pretending to speak revision 1.
 */
export const PROVIDER_HUB_NO_CONTRACT_VERSION = 0

/** The Cordis service key of the Host receiver, and its default wire namespace. */
export const PROVIDER_HUB_SERVICE = 'providerHub'

/** The wire namespace the browser mounts. */
export const PROVIDER_HUB_NAMESPACE = 'providerHub'

/**
 * The whole registry as one snapshot.
 *
 * `ProviderRegistry.snapshot()` never rejects: a provider that throws is
 * reported as a `failed` entry, so this endpoint cannot fail because of one
 * broken provider.
 */
export const PROVIDER_HUB_SNAPSHOT_DESCRIPTOR: InvocationDescriptor = {
  id: '@oleenwang/dsh-provider-hub#snapshot',
  service: PROVIDER_HUB_SERVICE,
  namespace: PROVIDER_HUB_NAMESPACE,
  method: 'snapshot',
  invocation: { kind: 'direct' },
  parameters: [],
  result: { mode: 'src-json' },
  description: 'Every provider registered in the process-wide provider registry, one entry per provider.',
}

/** The usage series of every provider for one date range. */
export const PROVIDER_HUB_USAGE_DESCRIPTOR: InvocationDescriptor = {
  id: '@oleenwang/dsh-provider-hub#usage',
  service: PROVIDER_HUB_SERVICE,
  namespace: PROVIDER_HUB_NAMESPACE,
  method: 'usage',
  invocation: { kind: 'direct' },
  parameters: [
    { name: 'range', wire: 'range', source: 'json', codec: { mode: 'src-json' } },
  ],
  result: { mode: 'src-json' },
  description: 'The usage series of every provider for one inclusive date range.',
}

/** Every invocation the hub owns, in registration order. */
export const PROVIDER_HUB_INVOCATIONS: readonly InvocationDescriptor[] = [
  PROVIDER_HUB_SNAPSHOT_DESCRIPTOR,
  PROVIDER_HUB_USAGE_DESCRIPTOR,
]

/**
 * The Host-half contribution the Typert registry accepts.
 *
 * The shape is structural on purpose: the registry's contribution type is
 * wider than the protocol package's `TypertRemoteContribution` (the Host
 * half also carries the service model), so the fact is spelled out here once
 * instead of being cast at every call site.
 */
export const PROVIDER_HUB_HOST_CONTRIBUTION = {
  package: PROVIDER_HUB_PACKAGE,
  face: 'host',
  schemas: [],
  model: { services: [], events: [], objects: [] },
  invocations: [...PROVIDER_HUB_INVOCATIONS],
} satisfies {
  package: string
  face: 'host'
  schemas: unknown[]
  model: { services: unknown[]; events: unknown[]; objects: unknown[] }
  invocations: unknown[]
}

/** The Client-half contribution the browser mounts. */
export const PROVIDER_HUB_CLIENT_CONTRIBUTION: TypertRemoteContribution = {
  package: PROVIDER_HUB_PACKAGE,
  descriptors: PROVIDER_HUB_INVOCATIONS,
}
