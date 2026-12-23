import assert from 'node:assert/strict'
import test from 'node:test'

import { renderToStaticMarkup } from 'react-dom/server'

import { ProviderHubPanel, type HubKey, type HubPanelState } from '../src/client/panel.js'
import { en } from '../src/client/i18n.js'

/** A translate function backed by the English dictionary. */
const t = (key: HubKey, params?: Record<string, unknown>): string => {
  const template = en[key] ?? key
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match))
}

/** Render a panel state to static markup. */
function render(state: Partial<HubPanelState>): string {
  const full: HubPanelState = {
    status: 'idle',
    snapshot: undefined,
    error: undefined,
    range: '7d',
    busy: false,
    ...state,
  }
  return renderToStaticMarkup(
    ProviderHubPanel({ t, state: full, refresh: () => {}, setRange: () => {} }),
  )
}

test('the loading state renders its own test id', () => {
  const markup = render({ status: 'loading', busy: true })
  assert.match(markup, /data-testid="provider-hub-loading"/)
  assert.match(markup, /role="status"/)
})

test('the error state renders the message and a retry action', () => {
  const markup = render({ status: 'error', error: 'remote exploded' })
  assert.match(markup, /data-testid="provider-hub-error"/)
  assert.match(markup, /role="alert"/)
  assert.match(markup, /remote exploded/)
  assert.match(markup, /<button/)
})

test('the no-kit state renders when no contract revision was observed', () => {
  const markup = render({
    status: 'ready',
    snapshot: { contractVersion: 0, entries: [] },
  })
  assert.match(markup, /data-testid="provider-hub-no-kit"/)
})

test('the empty state renders when no provider registered', () => {
  const markup = render({
    status: 'ready',
    snapshot: { contractVersion: 1, entries: [] },
  })
  assert.match(markup, /data-testid="provider-hub-empty"/)
})

test('one provider renders one card', () => {
  const markup = render({
    status: 'ready',
    snapshot: {
      contractVersion: 1,
      entries: [
        {
          status: 'ok',
          providerId: 'p1',
          identity: { id: 'p1', title: 'Provider One' },
          accounts: [],
          quota: [],
          usage: [],
          catalog: [],
        },
      ],
    },
  })
  assert.match(markup, /data-testid="provider-hub"/)
  assert.match(markup, /data-testid="provider-card-p1"/)
  assert.match(markup, /Provider One/)
})

test('a failed provider renders a degraded card, not an empty one', () => {
  const markup = render({
    status: 'ready',
    snapshot: {
      contractVersion: 1,
      entries: [
        {
          status: 'failed',
          providerId: 'broken',
          identity: { id: 'broken', title: 'Broken Provider' },
          error: 'upstream exploded',
        },
      ],
    },
  })
  assert.match(markup, /data-testid="provider-card-broken"/)
  assert.match(markup, /upstream exploded/)
  assert.match(markup, /role="alert"/)
})

test('a failed read after a successful one keeps the cards and shows the error', () => {
  const markup = render({
    status: 'error',
    error: 'remote exploded',
    snapshot: {
      contractVersion: 1,
      entries: [
        {
          status: 'ok',
          providerId: 'p1',
          identity: { id: 'p1', title: 'Provider One' },
          accounts: [],
          quota: [],
          usage: [],
          catalog: [],
        },
      ],
    },
  })
  assert.match(markup, /data-testid="provider-hub"/)
  assert.match(markup, /data-testid="provider-card-p1"/)
  assert.match(markup, /remote exploded/)
})

test('the range picker offers the three ranges', () => {
  const markup = render({
    status: 'ready',
    snapshot: {
      contractVersion: 1,
      entries: [
        {
          status: 'ok',
          providerId: 'p1',
          identity: { id: 'p1', title: 'Provider One' },
          accounts: [],
          quota: [],
          usage: [],
          catalog: [],
        },
      ],
    },
  })
  assert.match(markup, /<select/)
  assert.match(markup, /value="today"/)
  assert.match(markup, /value="7d"/)
  assert.match(markup, /value="30d"/)
})

test('the provider count is rendered with its parameter', () => {
  const markup = render({
    status: 'ready',
    snapshot: {
      contractVersion: 1,
      entries: [
        {
          status: 'ok',
          providerId: 'p1',
          identity: { id: 'p1', title: 'Provider One' },
          accounts: [],
          quota: [],
          usage: [],
          catalog: [],
        },
        {
          status: 'ok',
          providerId: 'p2',
          identity: { id: 'p2', title: 'Provider Two' },
          accounts: [],
          quota: [],
          usage: [],
          catalog: [],
        },
      ],
    },
  })
  assert.match(markup, /2 providers/)
})
