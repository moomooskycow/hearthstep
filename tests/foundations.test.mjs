import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel) => readFileSync(resolve(root, rel), 'utf8')

test('MIT LICENSE exists at repository root', () => {
  const license = read('LICENSE')
  assert.match(license, /MIT License/)
  assert.match(license, /Permission is hereby granted, free of charge/)
})

test('release metadata is consistent across release.json, static endpoints, and HTML meta tags', () => {
  const { version } = JSON.parse(read('release.json'))
  assert.match(version, /^v\d+\.\d+\.\d+$/)

  for (const file of ['public/version.json', 'public/api/health']) {
    const payload = JSON.parse(read(file))
    assert.equal(payload.ok, true)
    assert.equal(payload.service, 'hearthstep')
    assert.equal(payload.releaseVersion, version)
    assert.equal(payload.version, version)
  }

  for (const page of ['public/index.html', 'public/privacy/index.html', 'public/terms/index.html']) {
    const html = read(page)
    assert.match(html, new RegExp(`<meta name="release" content="${version.replace(/\./g, '\\.')}">`))
  }
})

test('stamp-release script generates release metadata and worker serves /api/health and /version.json', async () => {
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

    for (const path of ['/api/health', '/version.json']) {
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
    }

    const headRes = await worker.fetch(new Request('https://hearthstep.mistystep.io/api/health', { method: 'HEAD' }), env)
    assert.equal(headRes.status, 200)
    assert.equal(await headRes.text(), '')

    const postRes = await worker.fetch(new Request('https://hearthstep.mistystep.io/api/health', { method: 'POST' }), env)
    assert.equal(postRes.status, 405)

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
