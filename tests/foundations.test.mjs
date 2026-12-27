import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel) => readFileSync(resolve(root, rel), 'utf8')

function assertMatchesSchema(value, schema, rootDoc, path = '$') {
  const target = schema.$ref
    ? schema.$ref.replace(/^#\//, '').split('/').reduce((acc, k) => acc?.[k], rootDoc)
    : schema
  assert.ok(target, `missing schema for ${path}`)

  if ('const' in target) {
    assert.deepEqual(value, target.const, `${path} must equal ${JSON.stringify(target.const)}`)
  }
  if (target.type === 'boolean') {
    assert.equal(typeof value, 'boolean', `${path} must be boolean`)
  } else if (target.type === 'string') {
    assert.equal(typeof value, 'string', `${path} must be string`)
    if (target.minLength !== undefined) {
      assert.ok(value.length >= target.minLength, `${path} length must be >= ${target.minLength}`)
    }
    if (target.pattern) {
      assert.match(value, new RegExp(target.pattern), `${path} must match ${target.pattern}`)
    }
  } else if (target.type === 'object') {
    assert.ok(value && typeof value === 'object' && !Array.isArray(value), `${path} must be object`)
    for (const key of target.required || []) {
      assert.ok(key in value, `${path}.${key} is required`)
    }
    if (target.additionalProperties === false && target.properties) {
      for (const key of Object.keys(value)) {
        assert.ok(key in target.properties, `${path}.${key} is not allowed by schema`)
      }
    }
    for (const [key, propSchema] of Object.entries(target.properties || {})) {
      if (key in value) {
        assertMatchesSchema(value[key], propSchema, rootDoc, `${path}.${key}`)
      }
    }
  }
}

test('MIT LICENSE exists at repository root', () => {
  const license = read('LICENSE')
  assert.match(license, /MIT License/)
  assert.match(license, /Permission is hereby granted, free of charge/)
})

test('release metadata is consistent across release.json, static endpoints, discovery files, and HTML meta tags', () => {
  const { version } = JSON.parse(read('release.json'))
  assert.match(version, /^v\d+\.\d+\.\d+$/)

  for (const file of ['public/version.json', 'public/api/health']) {
    const payload = JSON.parse(read(file))
    assert.equal(payload.ok, true)
    assert.equal(payload.service, 'hearthstep')
    assert.equal(payload.sha, version)
    assert.equal(payload.releaseVersion, version)
    assert.equal(payload.version, version)
    assert.deepEqual(payload.links, { openapi: '/openapi.json', llms: '/llms.txt' })
  }

  const spec = JSON.parse(read('public/openapi.json'))
  assert.equal(spec.openapi, '3.1.0')
  assert.equal(spec.info.version, version.replace(/^v/, ''))

  const wrangler = JSON.parse(read('wrangler.jsonc'))
  for (const route of ['/api/health', '/api/health/', '/version.json', '/openapi.json', '/llms.txt']) {
    assert.ok(wrangler.assets.run_worker_first.includes(route), `wrangler run_worker_first missing ${route}`)
  }

  for (const page of ['public/index.html', 'public/privacy/index.html', 'public/terms/index.html']) {
    const html = read(page)
    assert.match(html, new RegExp(`<meta name="release" content="${version.replace(/\./g, '\\.')}">`))
  }
})

test('stamp-release script and worker serve /api/health, /version.json, /openapi.json, and /llms.txt matching OpenAPI contract', async () => {
  const fakeSha = '0123456789abcdef0123456789abcdef01234567'
  try {
    execFileSync(process.execPath, [resolve(root, 'scripts/stamp-release.mjs')], {
      cwd: root,
      env: { ...process.env, RELEASE_SHA: fakeSha },
    })
    const generated = read('src/release.generated.ts')
    assert.match(generated, new RegExp(fakeSha))

    const { default: worker } = await import(`../src/worker.ts?t=${Date.now()}`)
    const assetsCalls = []
    const env = {
      ASSETS: {
        async fetch(req) {
          assetsCalls.push(new URL(req.url).pathname)
          return new Response('asset-ok', { status: 200 })
        },
      },
    }

    const specRes = await worker.fetch(new Request('https://hearthstep.mistystep.io/openapi.json'), env)
    assert.equal(specRes.status, 200)
    assert.equal(specRes.headers.get('content-type'), 'application/json; charset=utf-8')
    assert.equal(specRes.headers.get('cache-control'), 'public, max-age=300')
    assert.equal(specRes.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(specRes.headers.get('referrer-policy'), 'no-referrer')
    const specText = await specRes.text()
    assert.equal(specText, read('public/openapi.json'))
    const spec = JSON.parse(specText)

    assert.equal(spec.openapi, '3.1.0')
    assert.deepEqual(spec.security, [])
    assert.deepEqual(Object.keys(spec.paths).sort(), ['/api/health', '/llms.txt', '/openapi.json', '/version.json'])

    assert.ok(spec.paths['/api/health'].get.description.includes('/api/health/'))
    assert.equal(spec.components.responses.HeadersOnly.content, undefined)

    // Validate every documented OpenAPI path against live Worker handlers
    for (const [path, pathItem] of Object.entries(spec.paths)) {
      const op = pathItem.get
      assert.ok(op, `${path} must define GET operation`)
      assert.ok(Array.isArray(op.security), `${path} must declare explicit security`)

      const getRes = await worker.fetch(new Request(`https://hearthstep.mistystep.io${path}`), env)
      assert.equal(getRes.status, 200, `GET ${path} status`)
      assert.equal(getRes.headers.get('x-content-type-options'), 'nosniff')
      assert.equal(getRes.headers.get('referrer-policy'), 'no-referrer')

      const okResp = op.responses['200']
      const declaredMediaType = Object.keys(okResp.content)[0]
      assert.ok(
        getRes.headers.get('content-type')?.startsWith(declaredMediaType),
        `GET ${path} content-type must start with ${declaredMediaType}`,
      )

      const schema = okResp.content[declaredMediaType].schema
      if (declaredMediaType === 'application/json') {
        const body = await getRes.json()
        assertMatchesSchema(body, schema, spec, `GET ${path}`)
      } else {
        const body = await getRes.text()
        assertMatchesSchema(body, schema, spec, `GET ${path}`)
      }

      assert.deepEqual(pathItem.head.security, [])
      assert.equal(pathItem.head.responses['200'].$ref, '#/components/responses/HeadersOnly')
      const headRes = await worker.fetch(new Request(`https://hearthstep.mistystep.io${path}`, { method: 'HEAD' }), env)
      assert.equal(headRes.status, 200, `HEAD ${path} status`)
      assert.equal(await headRes.text(), '')

      const postRes = await worker.fetch(new Request(`https://hearthstep.mistystep.io${path}`, { method: 'POST' }), env)
      assert.equal(postRes.status, 405, `POST ${path} status`)
      assert.equal(postRes.headers.get('allow'), 'GET, HEAD')
      assert.equal(postRes.headers.get('x-content-type-options'), 'nosniff')
      assert.equal(await postRes.text(), 'Method Not Allowed')
    }

    // Verify health & trailing-slash alias metadata + links
    for (const path of ['/api/health', '/api/health/', '/version.json']) {
      const res = await worker.fetch(new Request(`https://hearthstep.mistystep.io${path}`), env)
      assert.equal(res.status, 200)
      assert.equal(res.headers.get('content-type'), 'application/json; charset=utf-8')
      assert.equal(res.headers.get('cache-control'), 'no-store')
      const data = await res.json()
      assert.equal(data.ok, true)
      assert.equal(data.service, 'hearthstep')
      assert.equal(data.release, fakeSha)
      assert.equal(data.sha, fakeSha)
      assert.match(data.releaseVersion, /^v\d+\.\d+\.\d+$/)
      assert.deepEqual(data.links, { openapi: '/openapi.json', llms: '/llms.txt' })
    }

    // Verify /llms.txt matches real routes and static mirror
    const llmsRes = await worker.fetch(new Request('https://hearthstep.mistystep.io/llms.txt'), env)
    assert.equal(llmsRes.status, 200)
    assert.equal(llmsRes.headers.get('content-type'), 'text/plain; charset=utf-8')
    assert.equal(llmsRes.headers.get('cache-control'), 'public, max-age=300')
    const llmsText = await llmsRes.text()
    assert.equal(llmsText, read('public/llms.txt'))
    for (const route of ['/api/health', '/api/health/', '/version.json', '/openapi.json', '/llms.txt', '/privacy', '/terms', '?practice=wyrm', '?route=']) {
      assert.ok(llmsText.includes(route), `/llms.txt missing reference to ${route}`)
    }

    const pageRes = await worker.fetch(new Request('https://hearthstep.mistystep.io/privacy'), env)
    assert.equal(pageRes.status, 200)
    assert.deepEqual(assetsCalls, ['/privacy'])
  } finally {
    execFileSync(process.execPath, [resolve(root, 'scripts/stamp-release.mjs')], { cwd: root })
  }
})

test('standalone /privacy and /terms pages satisfy Misty Step contract and link from home footer', () => {
  const indexHtml = read('public/index.html')
  assert.match(indexHtml, /href="\/privacy"/)
  assert.match(indexHtml, /href="\/terms"/)
  assert.match(indexHtml, /id="dive"[^>]*aria-label="Dive"/)
  assert.match(indexHtml, /class="dive-key desktop-only"[^>]*>↓ \/ S<\/kbd>/)

  const privacyHtml = read('public/privacy/index.html')
  assert.match(privacyHtml, /Misty Step/)
  assert.match(privacyHtml, /hello@mistystep\.io/)
  assert.match(privacyHtml, /30 days/i)
  assert.match(privacyHtml, /Tennessee/)
  assert.match(privacyHtml, /localStorage/)
  assert.match(privacyHtml, /hosting logs/i)
  assert.match(privacyHtml, /Copy score link/)
  assert.match(privacyHtml, /color-scheme" content="light dark"/)

  const termsHtml = read('public/terms/index.html')
  assert.match(termsHtml, /Misty Step/)
  assert.match(termsHtml, /hello@mistystep\.io/)
  assert.match(termsHtml, /Tennessee/)
  assert.match(termsHtml, /MIT License/)
  assert.match(termsHtml, /as is/i)
  assert.match(termsHtml, /color-scheme" content="light dark"/)

  const legalCss = read('public/legal.css')
  assert.match(legalCss, /prefers-color-scheme:\s*dark/)
  assert.match(legalCss, /focus-visible/)
})

test('interactive button states maintain >=4.5:1 contrast without brightness filters on button faces', () => {
  const css = read('public/style.css')
  assert.doesNotMatch(css, /button:focus-visible[^{]*\{[^}]*filter:\s*brightness/)
  assert.doesNotMatch(css, /button(?::not\(:disabled\))?:hover\{[^}]*filter:\s*brightness/)

  const hex = (h) => [0, 2, 4].map((i) => parseInt(h.slice(1 + i, 3 + i), 16))
  const lum = (h) => hex(h)
    .map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
    .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0)
  const ratio = (a, b) => {
    const l1 = lum(a), l2 = lum(b)
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
  }

  const stops = (re, label) => {
    const m = css.match(re)
    assert.ok(m, `Missing CSS rule for ${label}`)
    return [...m[1].matchAll(/#[0-9a-f]{6}/gi)].map((x) => x[0])
  }

  const pairs = [
    ['ruby rest', '#fff8df', stops(/\.ruby:after\{background:linear-gradient\(([^)]+)\)/, 'ruby:after')],
    ['ruby focus-visible', '#fff9c4', stops(/\.ruby:after\{background:linear-gradient\(([^)]+)\)/, 'ruby:after')],
    ['ruby hover', '#ffffff', stops(/button\.ruby:not\(:disabled\):hover:after\{background:linear-gradient\(([^)]+)\)/, 'ruby:hover:after')],
    ['cozy-finish rest/focus', '#ffffff', stops(/\.panel button\.cozy-finish:after\{background:linear-gradient\(([^)]+)\)/, 'cozy-finish:after')],
    ['cozy-finish hover', '#ffffff', stops(/\.panel button\.cozy-finish:not\(:disabled\):hover:after\{background:linear-gradient\(([^)]+)\)/, 'cozy-finish:hover:after')],
    ['dive.ready rest/focus', '#ffffff', stops(/#dive\.ready:after\{background:linear-gradient\(([^)]+)\)/, 'dive.ready:after')],
    ['dive.ready hover', '#ffffff', stops(/#dive\.ready:not\(:disabled\):hover:after\{background:linear-gradient\(([^)]+)\)/, 'dive.ready:hover:after')],
  ]

  for (const [label, fg, bgs] of pairs) {
    assert.ok(bgs.length > 0, `No gradient stops found for ${label}`)
    for (const bg of bgs) {
      assert.ok(ratio(fg, bg) >= 4.5, `${label} contrast ${ratio(fg, bg).toFixed(2)}:1 (${fg} on ${bg}) below 4.5:1`)
    }
  }
})
