import { createHash } from 'node:crypto'
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const digest = data => createHash('sha256').update(data).digest('hex').slice(0, 20)

export function buildAssets(source, output) {
  // Retain every original URL, including unversioned assets and static API fallbacks.
  cpSync(source, output, { recursive: true })
  const paths = new Map()
  function emit(name, bytes, hash = digest(bytes)) {
    const path = `static/${hash}/${name}`
    mkdirSync(dirname(join(output, path)), { recursive: true })
    writeFileSync(join(output, path), bytes)
    paths.set(name, '/' + path)
  }

  for (const name of readdirSync(join(source, 'art'))) {
    if (/\.(webp|svg|ttf)$/.test(name)) {
      emit('art/' + name, readFileSync(join(source, 'art', name)))
    }
  }
  for (const name of readdirSync(source).filter(name => name.endsWith('.css'))) {
    const css = readFileSync(join(source, name), 'utf8')
    emit(name, css.replace(/url\(["']?\/?(art\/[^"')]+)["']?\)/g,
      (match, file) => paths.has(file) ? `url("${paths.get(file)}")` : match))
  }

  // One directory per module graph keeps native relative imports intact. Any
  // dependency change invalidates its importers without expiring the artwork.
  const modules = readdirSync(source).filter(name => name.endsWith('.js')).sort()
  const scripts = modules.map(name => [name, readFileSync(join(source, name), 'utf8')])
  const graph = digest(JSON.stringify(scripts))
  for (const [name, code] of scripts) emit(name, code, graph)
  const preload = modules.map(name => `<link rel="modulepreload" href="${paths.get(name)}">`).join('\n')

  for (const name of ['index.html', 'privacy/index.html', 'terms/index.html']) {
    let html = readFileSync(join(source, name), 'utf8')
    html = html.replace(/(src|href)="(?:\.\/|\/)?([^"]+)"/g,
      (match, attr, file) => paths.has(file) ? `${attr}="${paths.get(file)}"` : match)
    if (name === 'index.html') html = html.replace('</head>', preload + '\n</head>')
    writeFileSync(join(output, name), html)
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const output = resolve(root, 'dist')
  rmSync(output, { recursive: true, force: true })
  buildAssets(resolve(root, 'public'), output)
}
