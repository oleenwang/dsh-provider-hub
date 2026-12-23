import assert from 'node:assert/strict'
import test from 'node:test'

import { Context } from '@deepseek-ai/cordis'
import { providerRegistry, type ProviderContract } from 'dsh-provider-kit'

import { ProviderHubRemoteService, loadProviderKit } from '../src/remote.js'
import { PROVIDER_HUB_NO_CONTRACT_VERSION } from '../src/hub-wire.js'

/** A provider that publishes one account, one quota window and one usage point. */
const CONTRACT: ProviderContract = {
  identity: { id: 'test-provider', title: 'Test Provider' },
  contractVersion: 1,
  accounts: async () => [{ id: 'a1', label: 'Primary', status: 'active' }],
  quota: async () => [
    {
      providerId: 'test-provider',
      windows: [{ kind: 'week', used: 1, limit: 10 }],
      capturedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  usage: async range => [
    {
      providerId: 'test-provider',
      currency: 'USD',
      points: [{ date: range.from, requests: 1, inputTokens: 2, outputTokens: 3, costUsd: 0.5 }],
    },
  ],
  catalog: async () => [{ id: 'm1', title: 'Model One' }],
}

test('the shared kit is loadable in this profile', async () => {
  const kit = await loadProviderKit()
  assert.ok(kit, 'the hub must be able to load the shared kit')
  assert.equal(typeof kit.providerRegistry, 'function')
})

test('the snapshot endpoint reports the whole registry', async () => {
  const registry = providerRegistry()
  registry.clear()
  const dispose = registry.register(CONTRACT)
  const ctx = new Context()
  try {
    const service = new ProviderHubRemoteService(ctx)
    const snapshot = await service.snapshot()
    assert.equal(snapshot.contractVersion, 1)
    assert.equal(snapshot.entries.length, 1)
    const entry = snapshot.entries[0]
    assert.equal(entry?.status, 'ok')
    assert.equal(entry?.providerId, 'test-provider')
    assert.equal(entry?.accounts.length, 1)
    assert.equal(entry?.quota.length, 1)
    assert.equal(entry?.catalog.length, 1)
  } finally {
    dispose()
    registry.clear()
    await ctx.fiber.dispose()
  }
})

test('the usage endpoint aggregates the usage of every provider', async () => {
  const registry = providerRegistry()
  registry.clear()
  const dispose = registry.register(CONTRACT)
  const ctx = new Context()
  try {
    const service = new ProviderHubRemoteService(ctx)
    const usage = await service.usage({ from: '2026-01-01', to: '2026-01-07' })
    assert.equal(usage.length, 1)
    assert.equal(usage[0]?.providerId, 'test-provider')
    assert.equal(usage[0]?.points.length, 1)
    assert.equal(usage[0]?.points[0]?.date, '2026-01-01')
  } finally {
    dispose()
    registry.clear()
    await ctx.fiber.dispose()
  }
})

test('a provider that throws becomes a failed entry, the others survive', async () => {
  const registry = providerRegistry()
  registry.clear()
  const broken = registry.register({
    identity: { id: 'broken-provider', title: 'Broken' },
    contractVersion: 1,
    accounts: async () => { throw new Error('upstream exploded') },
  })
  const healthy = registry.register(CONTRACT)
  const ctx = new Context()
  try {
    const service = new ProviderHubRemoteService(ctx)
    const snapshot = await service.snapshot()
    assert.equal(snapshot.entries.length, 2)
    const brokenEntry = snapshot.entries.find(entry => entry.providerId === 'broken-provider')
    assert.equal(brokenEntry?.status, 'failed')
    assert.match(brokenEntry?.status === 'failed' ? brokenEntry.error : '', /upstream exploded/)
    const healthyEntry = snapshot.entries.find(entry => entry.providerId === 'test-provider')
    assert.equal(healthyEntry?.status, 'ok')
  } finally {
    broken()
    healthy()
    registry.clear()
    await ctx.fiber.dispose()
  }
})

test('an empty registry yields an empty snapshot, not an error', async () => {
  const registry = providerRegistry()
  registry.clear()
  const ctx = new Context()
  try {
    const service = new ProviderHubRemoteService(ctx)
    const snapshot = await service.snapshot()
    assert.deepEqual(snapshot.entries, [])
    assert.ok(snapshot.contractVersion > PROVIDER_HUB_NO_CONTRACT_VERSION)
    assert.deepEqual(await service.usage({ from: '2026-01-01', to: '2026-01-07' }), [])
  } finally {
    await ctx.fiber.dispose()
  }
})
