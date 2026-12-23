# @oleenwang/dsh-provider-hub

The **L2 shared UI shell** of the DSH LLM provider ecosystem: one settings page that shows every
provider registered against the shared provider contract.

中文版见 [`README.md`](README.md)。

## What it is

- **Host half** (`@oleenwang/dsh-provider-hub`): publishes the process-wide registry of `dsh-provider-kit` through a
  Typert Remote with exactly two methods — `providerHub.snapshot()` (the full snapshot of every provider)
  and `providerHub/usage(range)` (the usage series for one inclusive date range).
- **Web half** (`@oleenwang/dsh-provider-hub/client`): mounts the Remote in the browser, registers a
  `settings.section` slot and renders one card per provider with the kit's own React components.

## The red line

The hub knows **no upstream**: no endpoint, no header, no price table, no login flow — and it imports
**no provider package** (`dsh-commandcode-provider` / `dsh-opencode-go` are both forbidden).
`tests/architecture.test.ts` guards that line: the suite turns red as soon as either package name or
import appears in the source.

Therefore:

- Installing the hub requires no provider; adding a provider requires no hub change.
- A provider that fails renders as a **degraded** card carrying its error; the other cards keep working.
- No provider registered at all renders an empty state, not an error.

## Three layers

```
L2  @oleenwang/dsh-provider-hub        shared UI shell, renders every registered provider   ← this repository
L1  dsh-commandcode-provider / dsh-opencode-go   protocol, transport, pricing
L0  dsh-provider-kit        contract, registry, shared logic
```

The merge happens in the UI layer (L2), the upgrade happens in the provider packages (L1). A provider
never imports the hub, the hub never imports a provider; they meet only through the registry.

## Install

```bash
npm install @oleenwang/dsh-provider-hub
```

`dsh-provider-kit` is an **optional peer dependency**: without the kit in the Host the hub renders a
"the Host has no shared provider kit installed" empty state instead of failing. The Web half bundles the
kit into its own artifact, so it is not resolved at runtime.

## Usage

The Web half is injected by the DSH plugin loader through `dsh.client.inject` in `package.json`
(`@deepseek-ai/dsh-client-locale`, `@deepseek-ai/dsh-client-ui-settings`, `@deepseek-ai/dsh-api-remotes`);
the Host side only needs `apply(ctx)`.

## Ranges

Three ranges are offered: `today` / `7d` / `30d`. The range is inclusive; `rangeOf()` turns it into
`{ from, to }` (`to` includes the whole last day, up to 23:59:59.999).

## Copy

- The hub's own copy (title, refresh, range picker, empty and degraded states) is **Chinese and English**,
  registered under the `settings.provider-hub` locale namespace.
- **The kit's own components ship English copy only**: the kit deliberately carries no translation
  bundle so that it stays protocol- and locale-neutral. The provider detail blocks (accounts, quota,
  usage, models) are therefore English while the chrome follows the interface language.

## Scripts

| Script | What it does |
|---|---|
| `npm run typecheck` | `tsc --noEmit` over `src/` and `tests/` |
| `npm test` | `node --test` over `tests/` |
| `npm run build` | `tsdown` build into `lib/` (Host as ESM, Client as CJS in the official DSH client shape) |
| `npm run verify` | all three, in that order |

## Verification status

**Verified** on this machine:

- `tsc --noEmit` reports no diagnostics;
- all 37 unit tests pass (architecture red line, wire contract, the Remote endpoints against a real
  `Context`, the store state machine, the rendered panel);
- the `tsdown` build succeeds and the artifacts were checked by reading them: `lib/client.js` contains
  `__ModuleLoader__.load` and `return module.exports`, `lib/index.js` is ESM and keeps the kit out of
  the Host bundle behind a dynamic `import()`.

**Asserted-pending** (not done, do not treat as verified):

- the plugin was never loaded in a real DSH profile;
- `lib/client.js` was never loaded in a real browser;
- no live upstream API was called;
- no real GitHub Actions CI run was observed.

## License

MIT — see [`LICENSE`](LICENSE).
