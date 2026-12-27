import test from 'node:test'
import assert from 'node:assert/strict'
import { appendFileSync, cpSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildAssets } from '../scripts/build-assets.mjs'

const source = fileURLToPath(new URL('../public/', import.meta.url))
const read = (root, file) => readFileSync(join(root, file), 'utf8')
function temporary(t) {
  const dir = mkdtempSync(join(tmpdir(), 'hearthstep-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}

test('published pages preload the module graph and only fingerprinted paths are immutable', t => {
  const out = temporary(t)
  buildAssets(source, out)
  const headers = read(out, '_headers')
  assert.match(headers, /\/static\/\*\n  Cache-Control: public, max-age=31536000, immutable/)
  assert.equal(headers.match(/immutable/g).length, 1)
  for (const name of ['index.html', 'privacy/index.html', 'terms/index.html']) {
    const page = read(out, name)
    const assets = [...page.matchAll(/(?:src|href)="([^"]+\.(?:css|js|webp|svg|ttf))"/g)].map(m => m[1])
    assert.ok(assets.length)
    for (const path of assets) {
      assert.match(path, /^\/static\/[a-f0-9]{20}\//)
      const bytes = readFileSync(join(out, path))
      if (path.endsWith('.css')) {
        const font = bytes.toString().match(/url\("(\/static\/[^"]+\/art\/jersey.ttf)"\)/)[1]
        assert.deepEqual(readFileSync(join(out, font)), readFileSync(join(source, 'art/jersey.ttf')))
        if (name === 'index.html') assert.ok(assets.includes(font))
      }
    }
    if (name === 'index.html') {
      const entry = page.match(/<script type="module" src="([^"]+)"/)[1]
      for (const file of readdirSync(source).filter(name => name.endsWith('.js'))) {
        const path = entry.replace(/main\.js$/, file)
        assert.ok(page.includes(`rel="modulepreload" href="${path}"`))
        assert.equal(read(out, path), read(source, file))
      }
    } else assert.ok(!page.includes('modulepreload'))
  }
  for (const file of ['main.js', 'style.css', 'art/star.svg', 'version.json', 'api/health', 'openapi.json', 'llms.txt']) {
    assert.equal(read(out, file), read(source, file))
  }
})

test('asset URLs survive identical builds and change with dependencies', t => {
  const input = temporary(t)
  const output = temporary(t)
  cpSync(source, input, { recursive: true })
  function paths() {
    buildAssets(input, output)
    return Object.fromEntries([...read(output, 'index.html').matchAll(/"(\/static\/[^"]+\/([^/"]+))"/g)]
      .map(([, path, name]) => [name, path]))
  }
  const first = paths()
  assert.deepEqual(paths(), first)
  appendFileSync(join(input, 'course.js'), '\n')
  const second = paths()
  assert.notEqual(second['main.js'], first['main.js'])
  assert.equal(second['title.webp'], first['title.webp'])
  appendFileSync(join(input, 'art/jersey.ttf'), 'x')
  const third = paths()
  assert.notEqual(third['jersey.ttf'], second['jersey.ttf'])
  assert.notEqual(third['style.css'], second['style.css'])
  assert.equal(third['main.js'], second['main.js'])
})
