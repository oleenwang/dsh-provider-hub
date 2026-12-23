import { defineConfig } from 'tsdown'

/**
 * The hub ships two halves.
 *
 * The Host half is plain ESM: it publishes the shared registry through a
 * Typert Remote and keeps every Harness package external, so the plugin
 * shares one registry instance with the providers that registered into it.
 *
 * The Web half is the DSH client artifact: a CommonJS bundle wrapped in the
 * Harness module loader, so the browser can `require()` the Harness client
 * packages it shares with the shell. The shared kit is INLINED (the browser
 * module table has no entry for it), while React and the Harness packages stay
 * external.
 */
export default defineConfig([
  {
    entry: {
      index: 'src/index.ts',
    },
    format: ['esm'],
    platform: 'node',
    target: 'es2022',
    outDir: 'lib',
    clean: true,
    sourcemap: true,
    dts: true,
    // The sources import each other with explicit `.js` extensions, which the
    // declaration bundler cannot chase into its own output. Emitting one
    // declaration file per source keeps the published types correct.
    dtsOptions: { resolve: false },
    outExtensions: () => ({ js: '.js', dts: '.d.ts' }),
    deps: {
      neverBundle: [
        '@deepseek-ai/cordis',
        '@deepseek-ai/dsh-typert-protocol',
        'dsh-provider-kit',
        'react',
        'react/jsx-runtime',
      ],
    },
  },
  {
    entry: {
      client: 'src/client/index.ts',
    },
    format: ['cjs'],
    platform: 'browser',
    target: 'es2022',
    outDir: 'lib',
    // The Host half owns the cleaning of `lib`; this half adds to it.
    clean: false,
    sourcemap: true,
    dts: true,
    dtsOptions: { resolve: false },
    outExtensions: () => ({ js: '.js', dts: '.d.ts' }),
    banner: {
      js: 'window.__ModuleLoader__.load({ id: "@oleenwang/dsh-provider-hub", factory: (require) => { var module = { exports: {} }; var exports = module.exports;',
    },
    footer: {
      js: 'return module.exports; } });',
    },
    define: {
      'process.env.NODE_ENV': '"production"',
    },
    deps: {
      // The browser module table knows the Harness packages and React, but not
      // the shared kit: the kit's client half is inlined into this bundle.
      alwaysBundle: [/^dsh-provider-kit(\/.*)?$/],
      neverBundle: [
        '@deepseek-ai/cordis',
        'react',
        'react/jsx-runtime',
        'react-dom',
      ],
    },
  },
])
