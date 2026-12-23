/**
 * The settings page that mounts the hub's panel.
 *
 * The panel itself is a pure function of its props (`./panel.tsx`); this
 * module is the part that lives in the browser: it subscribes to the store
 * and re-renders the panel whenever the Host published a new snapshot.
 *
 * The subscription uses `useSyncExternalStore`, so the page re-renders
 * exactly when the store publishes — never on its own.
 *
 * @module @oleenwang/dsh-provider-hub/client/section
 */

import * as React from 'react'
import { ProviderHubPanel, type HubKey, type HubPanelState } from './panel.js'
import type { HubStore } from './store.js'

/** The translate function the framework injects into a localized slot. */
export type HubSectionTranslate = (key: HubKey, params?: Record<string, unknown>) => string

/** The props the framework injects into the settings section. */
export interface ProviderHubSectionProps {
  /** Translate a key of the hub's dictionary. */
  t: HubSectionTranslate
  /** The store holding the last snapshot the Host published. */
  store: HubStore
}

/**
 * The settings section body.
 *
 * @param props - the injected props.
 */
export function ProviderHubSection(props: ProviderHubSectionProps): React.ReactElement {
  const { store, t } = props
  const state = React.useSyncExternalStore(store.subscribe, store.getState, store.getState)
  const panel: HubPanelState = {
    status: state.status,
    snapshot: state.snapshot,
    error: state.error,
    range: state.range,
    busy: state.status === 'loading',
  }
  return (
    <ProviderHubPanel
      t={t}
      state={panel}
      refresh={() => store.refresh()}
      setRange={range => store.setRange(range)}
    />
  )
}
