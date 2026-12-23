/**
 * The hub's own copy.
 *
 * The hub renders facts that come from the shared contract (accounts, quota
 * windows, usage points, model catalogs). Those facts are rendered by the
 * kit's own components, which speak English; the copy in this file is the
 * chrome the hub owns: the page title, the refresh action, the range picker
 * and the empty and degraded states.
 *
 * @module @oleenwang/dsh-provider-hub/client/i18n
 */

/** The locale namespace of the hub's settings page. */
export const PROVIDER_HUB_LOCALE_NS = 'settings.provider-hub'

/** Every key of the hub's dictionary. */
export type ProviderHubKey =
  | 'nav' | 'title' | 'subtitle' | 'refresh' | 'refreshing' | 'loading' | 'empty' | 'emptyKit'
  | 'error' | 'retry' | 'accounts' | 'quota' | 'usage' | 'models' | 'degraded' | 'degradedHint'
  | 'rangeLabel' | 'rangeToday' | 'range7d' | 'range30d' | 'providerCount'

/** The Simplified Chinese dictionary. */
export const zh: Record<ProviderHubKey, string> = {
  nav: '服务商总览',
  title: '服务商总览',
  subtitle: '所有已接入共享 provider 契约的服务商，一页查看额度、账号、用量与模型。',
  refresh: '刷新',
  refreshing: '正在刷新…',
  loading: '正在读取服务商数据…',
  empty: '还没有服务商注册到共享 provider 契约中。安装并启用任意 provider 插件后，这里会显示它的额度与用量。',
  emptyKit: '宿主未安装共享 provider 套件（dsh-provider-kit），因此没有可读取的服务商注册表。',
  error: '读取服务商数据失败。',
  retry: '重试',
  accounts: '账号',
  quota: '额度',
  usage: '用量',
  models: '模型',
  degraded: '该服务商的数据不可用',
  degradedHint: '该服务商的共享契约实现抛出了错误；其余服务商不受影响。',
  rangeLabel: '统计区间',
  rangeToday: '今天',
  range7d: '近 7 天',
  range30d: '近 30 天',
  providerCount: '共 {count} 个服务商',
}

/** The English dictionary. */
export const en: Record<ProviderHubKey, string> = {
  nav: 'Providers',
  title: 'Provider hub',
  subtitle: 'Every provider that joined the shared provider contract, with its quota, accounts, usage and models.',
  refresh: 'Refresh',
  refreshing: 'Refreshing…',
  loading: 'Reading provider data…',
  empty: 'No provider has joined the shared provider contract yet. Install and enable a provider plugin and its quota and usage show up here.',
  emptyKit: 'The Host has no shared provider kit (dsh-provider-kit) installed, so there is no provider registry to read.',
  error: 'The provider data could not be read.',
  retry: 'Retry',
  accounts: 'Accounts',
  quota: 'Quota',
  usage: 'Usage',
  models: 'Models',
  degraded: 'This provider is unavailable',
  degradedHint: 'The provider’s shared contract threw; the other providers are unaffected.',
  rangeLabel: 'Range',
  rangeToday: 'Today',
  range7d: 'Last 7 days',
  range30d: 'Last 30 days',
  providerCount: '{count} providers',
}
