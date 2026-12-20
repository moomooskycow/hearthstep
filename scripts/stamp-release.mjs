import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const releaseMeta = JSON.parse(readFileSync(resolve(root, 'release.json'), 'utf8'))
const version = process.env.RELEASE_VERSION || releaseMeta.version || 'v1.1.0'

let sha = process.env.RELEASE_SHA || ''
if (!sha) {
  try {
    sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()
  } catch {
    sha = version
  }
}

const outPath = resolve(root, 'src/release.generated.ts')
const content = `// Generated at build/deploy time by scripts/stamp-release.mjs\nexport const RELEASE = {\n  service: 'hearthstep',\n  version: ${JSON.stringify(version)},\n  sha: ${JSON.stringify(sha)},\n} as const\n`

let current = ''
try {
  current = readFileSync(outPath, 'utf8')
} catch {}

if (current !== content) {
  mkdirSync(dirname(outPath), { recursive: true })
  writeFileSync(outPath, content, 'utf8')
}
