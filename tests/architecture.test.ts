import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

/** The package root, found by walking up to the `package.json`. */
function packageRoot(): string {
  let dir = fileURLToPath(new URL('.', import.meta.url))
  for (let i = 0; i < 6; i += 1) {
    if (existsSync(join(dir, 'package.json'))) return dir
    dir = join(dir, '..')
  }
  throw new Error('package.json not found above the test file')
}

const root = packageRoot()
const srcRoot = join(root, 'src')

/** Every source file of the hub, relative to `src/`. */
function sourceFiles(dir: string = srcRoot): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) {
      out.push(...sourceFiles(full))
    } else if (/\.(ts|tsx|js|mjs)$/.test(entry)) {
      out.push(full)
    }
  }
  return out
}

const files = sourceFiles()

/** The providers the hub must never know about. */
const FORBIDDEN = ['dsh-commandcode-provider', 'dsh-opencode-go']

test('the hub has source files', () => {
  assert.ok(files.length >= 5)
})

test('the hub never names a concrete provider package', () => {
  const offenders: string[] = []
  for (const file of files) {
    const text = readFileSync(file, 'utf8')
    for (const name of FORBIDDEN) {
      if (text.includes(name)) offenders.push(`${file}: ${name}`)
    }
  }
  assert.deepEqual(offenders, [])
})

test('the hub never imports a concrete provider package', () => {
  const offenders: string[] = []
  for (const file of files) {
    const text = readFileSync(file, 'utf8')
    for (const match of text.matchAll(/^\s*import\s+(?!type\b)(?:\*\s+as\s+\w+|\{[^}]*\}|\w+)\s+from\s+['"]([^'"]+)['"]/gm)) {
      const spec = match[1] ?? ''
      for (const name of FORBIDDEN) {
        if (spec.includes(name)) offenders.push(`${file}: ${spec}`)
      }
    }
  }
  assert.deepEqual(offenders, [])
})

test('the client half only imports the kit and react at runtime', () => {
  const runtimeImports = new Set<string>()
  for (const file of files.filter(item => item.includes(join('src', 'client')))) {
    const text = readFileSync(file, 'utf8')
    for (const match of text.matchAll(/^\s*import\s+(?!type\b)(?:\*\s+as\s+\w+|\{[^}]*\}|\w+)\s+from\s+['"]([^'"]+)['"]/gm)) {
      const spec = match[1] ?? ''
      if (!spec.startsWith('.')) runtimeImports.add(spec)
    }
  }
  assert.deepEqual([...runtimeImports].sort(), ['dsh-provider-kit/client', 'react'])
})

test('the hub never hardcodes an upstream endpoint, header or price', () => {
  const offenders: string[] = []
  const patterns = [
    /https?:\/\/(?!127\.0\.0\.1|localhost)[a-z0-9.-]+\.[a-z]{2,}/i,
    /authorization\s*:/i,
    /x-api-key/i,
    /bearer\s+\$/i,
  ]
  for (const file of files) {
    const text = readFileSync(file, 'utf8')
    for (const pattern of patterns) {
      if (pattern.test(text)) offenders.push(`${file}: ${pattern.source}`)
    }
  }
  assert.deepEqual(offenders, [])
})

test('every own class name in the client half is prefixed dsh-hub-', () => {
  const offenders: string[] = []
  for (const file of files.filter(item => item.includes(join('src', 'client')))) {
    const text = readFileSync(file, 'utf8')
    for (const match of text.matchAll(/className="([^"]+)"/g)) {
      for (const name of (match[1] ?? '').split(/\s+/)) {
        if (!name.startsWith('dsh-hub')) offenders.push(`${file}: ${name}`)
      }
    }
  }
  assert.deepEqual(offenders, [])
})
