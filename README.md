# @oleenwang/dsh-provider-hub

DSH LLM provider 生态的 **L2 统一 UI 壳**：一个设置页里同时展示所有已注册到共享契约的服务商。

英文版见 [`README.en.md`](README.en.md)。

## 它是什么

- **Host 半边**（`@oleenwang/dsh-provider-hub`）：把 `dsh-provider-kit` 的进程级注册表通过一个 Typert Remote 暴露出去，
  暴露两个方法：`providerHub.snapshot()`（全部服务商的完整快照）与 `providerHub/usage(range)`（指定区间的用量序列）。
- **Web 半边**（`@oleenwang/dsh-provider-hub/client`）：在浏览器里挂载 Remote，注册 `settings.section` 插槽，
  用 kit 自带的 React 组件把每个服务商渲染成一张卡片。

## 红线

hub **不认识任何上游**：没有 endpoint、没有 header、没有价格表、没有登录流程，
而且 **不 import 任何具体 provider 包**（`dsh-commandcode-provider` / `dsh-opencode-go` 都不许出现）。
这条红线由 `tests/architecture.test.ts` 守护：源码里一旦出现这两个包名或它们的 import，测试立刻变红。

因此：

- 装 hub 不需要装任何 provider；装 provider 不需要改 hub。
- provider 挂了 → 它的卡片变成 **degraded**（显示错误信息），其余卡片照常渲染。
- 一个 provider 都没注册 → 显示空态提示，而不是报错。

## 三层架构

```
L2  @oleenwang/dsh-provider-hub        统一 UI 壳，渲染每一个已注册的服务商   ← 本仓库
L1  dsh-commandcode-provider / dsh-opencode-go   协议、传输、计价
L0  dsh-provider-kit        契约、注册表、共享逻辑
```

合并发生在 UI 层（L2），升级发生在 provider 包（L1）。provider 永远不 import hub，hub 永远不 import provider，
双方只通过注册表相遇。

## 安装

```bash
npm install @oleenwang/dsh-provider-hub
```

`dsh-provider-kit` 是 **可选 peer dependency**：宿主没装 kit 时，hub 会显示 "宿主未安装共享 provider 套件" 的空态，
不会报错。浏览器半边把 kit 打进自己的 bundle，因此运行时不需要单独解析它。

## 用法

Web 半边由 DSH 的插件加载器按 `package.json` 的 `dsh.client.inject` 注入
（`@deepseek-ai/dsh-client-locale`、`@deepseek-ai/dsh-client-ui-settings`、`@deepseek-ai/dsh-api-remotes`），
宿主侧只需要 `apply(ctx)`。

## 区间

统计区间有三档：`today` / `7d` / `30d`。区间是闭区间，`rangeOf()` 把区间换算成
`{ from, to }`（`to` 含当天 23:59:59.999）。

## 文案

- hub 自己的文案（标题、刷新、区间选择器、空态、degraded 提示）**中英双语**，
  通过 `settings.provider-hub` 这个 locale namespace 注册。
- **kit 自带组件的文案只有英文**：kit 刻意不携带翻译包，保持协议中立与语言中立。
  所以页面里 provider 明细区块（账号、额度、用量、模型）是英文，外壳是当前界面语言。

## 脚本

| Script | 作用 |
|---|---|
| `npm run typecheck` | 对 `src/` 与 `tests/` 跑 `tsc --noEmit` |
| `npm test` | 对 `tests/` 跑 `node --test` |
| `npm run build` | `tsdown` 构建 `lib/`（Host 为 ESM，Client 为 DSH 官方客户端形态的 CJS） |
| `npm run verify` | 依次执行上面三个 |

## 验证状态

已在本机 **verified**：

- `tsc --noEmit` 无诊断；
- 37 个单测全部通过（架构红线、wire 契约、真实 `Context` 下的 Remote 端点、store 状态机、面板渲染）；
- `tsdown` 构建成功，产物形态经文本检查：`lib/client.js` 包含 `__ModuleLoader__.load` 与 `return module.exports`，
  `lib/index.js` 为 ESM 且 kit 以动态 `import()` 保留在宿主 bundle 之外。

**asserted-pending**（尚未做，不能当作已验证）：

- 未在真实 DSH profile 中加载本插件；
- 未在真实浏览器里加载 `lib/client.js`；
- 未打真实上游 API；
- 未跑真实 GitHub Actions CI。

## License

MIT — 见 [`LICENSE`](LICENSE)。
