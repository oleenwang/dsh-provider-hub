/**
 * The provider hub's settings page.
 *
 * The page renders what the Host published: one card per provider registered
 * in the shared registry, drawn with the shared kit's own components, so every
 * provider looks the same here no matter which upstream it talks to.
 *
 * # Contracts
 *
 * 1. The page never talks to a provider itself; it only reads the snapshot the
 *    Host assembled. A provider that failed is rendered as a degraded card
 *    with the error message, never as an empty card that looks healthy.
 * 2. A provider that published no quota, no accounts or no catalog renders an
 *    explicit empty state (the kit's components own that wording).
 * 3. The page's own copy is localized through the injected `t`; the kit's
 *    components ship English copy, which is documented in the README.
 *
 * @module @oleenwang/dsh-provider-hub/client/panel
 */

import * as React from 'react'
import { AccountList, ModelMultiSelect, QuotaPanel, UsageTable } from 'dsh-provider-kit/client'
import type { ProviderSnapshot, ProviderSnapshotEntry } from 'dsh-provider-kit'

/** The translate function the framework injects into a localized slot. */
export type HubTranslate = (key: HubKey, params?: Record<string, unknown>) => string

/** The keys of the hub's own dictionary. */
export type HubKey =
  | 'nav' | 'title' | 'subtitle' | 'refresh' | 'refreshing' | 'loading' | 'empty' | 'emptyKit'
  | 'error' | 'retry' | 'accounts' | 'quota' | 'usage' | 'models' | 'degraded' | 'degradedHint'
  | 'rangeLabel' | 'rangeToday' | 'range7d' | 'range30d' | 'providerCount'

/** The state the page renders. */
export interface HubPanelState {
  /** Whether the last read succeeded. */
  status: 'idle' | 'loading' | 'ready' | 'error'
  /** The last snapshot, kept across failed reads. */
  snapshot: ProviderSnapshot | undefined
  /** The error message of the last failed read. */
  error: string | undefined
  /** The selected usage range. */
  range: 'today' | '7d' | '30d'
  /** Whether a read is currently running. */
  busy: boolean
}

/** The props the framework injects into the page. */
export interface HubPanelProps {
  /** Translate a key of the hub's dictionary. */
  t: HubTranslate
  /** The current state. */
  state: HubPanelState
  /** Ask for a fresh read. */
  refresh: () => void
  /** Change the usage range. */
  setRange: (range: 'today' | '7d' | '30d') => void
}

const RANGES: { id: 'today' | '7d' | '30d'; label: HubKey }[] = [
  { id: 'today', label: 'rangeToday' },
  { id: '7d', label: 'range7d' },
  { id: '30d', label: 'range30d' },
]

/**
 * The page body.
 *
 * @param props - the injected props.
 */
export function ProviderHubPanel(props: HubPanelProps): React.ReactElement {
  const { t, state } = props
  if (state.status === 'loading' && !state.snapshot) {
    return (
      <div className="dsh-hub" data-testid="provider-hub-loading">
        <p role="status">{t('loading')}</p>
      </div>
    )
  }
  if (state.status === 'error' && !state.snapshot) {
    return (
      <div className="dsh-hub" data-testid="provider-hub-error">
        <p role="alert">{t('error')}</p>
        {state.error ? <p className="dsh-hub__error-detail">{state.error}</p> : null}
        <button type="button" onClick={props.refresh}>{t('retry')}</button>
      </div>
    )
  }
  const snapshot = state.snapshot
  const entries = snapshot?.entries ?? []
  if (!snapshot || snapshot.contractVersion === 0) {
    return (
      <div className="dsh-hub" data-testid="provider-hub-no-kit">
        <p>{t('emptyKit')}</p>
        <button type="button" onClick={props.refresh}>{t('refresh')}</button>
      </div>
    )
  }
  if (!entries.length) {
    return (
      <div className="dsh-hub" data-testid="provider-hub-empty">
        <p>{t('empty')}</p>
        <button type="button" onClick={props.refresh}>{t('refresh')}</button>
      </div>
    )
  }
  return (
    <div className="dsh-hub" data-testid="provider-hub">
      <header className="dsh-hub__header">
        <div>
          <h2 className="dsh-hub__title">{t('title')}</h2>
          <p className="dsh-hub__subtitle">{t('subtitle')}</p>
          <p className="dsh-hub__count">{t('providerCount', { count: entries.length })}</p>
        </div>
        <div className="dsh-hub__actions">
          <label className="dsh-hub__range">
            <span>{t('rangeLabel')}</span>
            <select
              value={state.range}
              onChange={event => props.setRange(event.target.value as HubPanelState['range'])}
            >
              {RANGES.map(range => (
                <option key={range.id} value={range.id}>{t(range.label)}</option>
              ))}
            </select>
          </label>
          <button type="button" onClick={props.refresh} disabled={state.busy}>
            {state.busy ? t('refreshing') : t('refresh')}
          </button>
        </div>
      </header>
      {state.status === 'error' ? (
        <p className="dsh-hub__error-detail" role="alert">{state.error ?? t('error')}</p>
      ) : null}
      <div className="dsh-hub__cards">
        {entries.map(entry => <ProviderCard key={entry.providerId} entry={entry} t={t} />)}
      </div>
    </div>
  )
}

/**
 * One provider's card.
 *
 * @param props.entry - the provider's snapshot entry.
 * @param props.t - the translate function.
 */
export function ProviderCard(props: {
  entry: ProviderSnapshotEntry
  t: HubTranslate
}): React.ReactElement {
  const { entry, t } = props
  if (entry.status === 'failed') {
    return (
      <section className="dsh-hub-card dsh-hub-card--failed" data-testid={`provider-card-${entry.providerId}`}>
        <h3 className="dsh-hub-card__title">{entry.identity.title}</h3>
        <p role="alert">{t('degraded')}</p>
        <p className="dsh-hub-card__hint">{t('degradedHint')}</p>
        <pre className="dsh-hub-card__error">{entry.error}</pre>
      </section>
    )
  }
  const quota = entry.quota[0]
  return (
    <section className="dsh-hub-card" data-testid={`provider-card-${entry.providerId}`}>
      <h3 className="dsh-hub-card__title">{entry.identity.title}</h3>
      {entry.identity.subtitle ? <p className="dsh-hub-card__subtitle">{entry.identity.subtitle}</p> : null}
      <div className="dsh-hub-card__block">
        <h4>{t('quota')}</h4>
        {quota ? <QuotaPanel snapshot={quota} /> : <p className="dsh-hub-card__empty">{t('quota')}</p>}
      </div>
      <div className="dsh-hub-card__block">
        <h4>{t('accounts')}</h4>
        <AccountList accounts={entry.accounts} />
      </div>
      <div className="dsh-hub-card__block">
        <h4>{t('usage')}</h4>
        <UsageTable series={entry.usage} />
      </div>
      <div className="dsh-hub-card__block">
        <h4>{t('models')}</h4>
        <ModelMultiSelect models={entry.catalog} selected={[]} />
      </div>
    </section>
  )
}
