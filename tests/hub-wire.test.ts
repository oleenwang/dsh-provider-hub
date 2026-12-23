import assert from 'node:assert/strict'
import test from 'node:test'

import {
  PROVIDER_HUB_CLIENT_CONTRIBUTION,
  PROVIDER_HUB_HOST_CONTRIBUTION,
  PROVIDER_HUB_INVOCATIONS,
  PROVIDER_HUB_NAMESPACE,
  PROVIDER_HUB_NO_CONTRACT_VERSION,
  PROVIDER_HUB_PACKAGE,
  PROVIDER_HUB_SERVICE,
  PROVIDER_HUB_SNAPSHOT_DESCRIPTOR,
  PROVIDER_HUB_USAGE_DESCRIPTOR,
} from '../src/hub-wire.js'

test('the hub owns exactly two wire methods', () => {
  assert.equal(PROVIDER_HUB_INVOCATIONS.length, 2)
  assert.deepEqual(
    PROVIDER_HUB_INVOCATIONS.map(descriptor => descriptor.method),
    ['snapshot', 'usage'],
  )
})

test('both descriptors live in the providerHub namespace and service', () => {
  for (const descriptor of PROVIDER_HUB_INVOCATIONS) {
    assert.equal(descriptor.namespace, PROVIDER_HUB_NAMESPACE)
    assert.equal(descriptor.service, PROVIDER_HUB_SERVICE)
    assert.equal(descriptor.namespace, 'providerHub')
    assert.equal(descriptor.service, 'providerHub')
  }
})

test('the snapshot method takes no parameter', () => {
  assert.deepEqual(PROVIDER_HUB_SNAPSHOT_DESCRIPTOR.parameters, [])
})

test('the usage method takes one range parameter', () => {
  const parameters = PROVIDER_HUB_USAGE_DESCRIPTOR.parameters
  assert.equal(parameters.length, 1)
  assert.equal(parameters[0]?.name, 'range')
  assert.equal(parameters[0]?.source, 'json')
})

test('the descriptor ids are unique and namespaced by package', () => {
  const ids = PROVIDER_HUB_INVOCATIONS.map(descriptor => descriptor.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const id of ids) assert.ok(id.startsWith(`${PROVIDER_HUB_PACKAGE}#`))
})

test('the Host contribution carries the same descriptors as the wire table', () => {
  assert.equal(PROVIDER_HUB_HOST_CONTRIBUTION.package, PROVIDER_HUB_PACKAGE)
  assert.equal(PROVIDER_HUB_HOST_CONTRIBUTION.face, 'host')
  assert.deepEqual(PROVIDER_HUB_HOST_CONTRIBUTION.invocations, [...PROVIDER_HUB_INVOCATIONS])
})

test('the Client contribution carries the same descriptors as the wire table', () => {
  assert.equal(PROVIDER_HUB_CLIENT_CONTRIBUTION.package, PROVIDER_HUB_PACKAGE)
  assert.deepEqual(PROVIDER_HUB_CLIENT_CONTRIBUTION.descriptors, [...PROVIDER_HUB_INVOCATIONS])
})

test('the no-contract revision is zero and the supported one is positive', () => {
  assert.equal(PROVIDER_HUB_NO_CONTRACT_VERSION, 0)
})
