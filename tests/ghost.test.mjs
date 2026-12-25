import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../public/run.js'
import { encodeReplay, ghostFor } from '../public/ghost.js'

function replay(seed, mode, presses, limit = 8000, version = 2) {
  const original = new Run(seed, mode, undefined, version)
  const token = version === 1 ? encodeReplay(presses, 1) : encodeReplay(presses)
  assert.ok(token.startsWith(version + '_'))
  const ghost = ghostFor(seed, mode, token)
  const state = r => [r.version, r.x, r.y, r.vy, r.score, r.hearts, r.stars,
    r.bells, r.maxChain, r.perfects, r.rushes, r.gifts, r.prizes, r.done]
  for (let tick = 0; tick < limit && !original.done; tick++) {
    for (const press of presses) if (press === tick) original.press()
    original.step()
    ghost.step()
    assert.deepEqual(state(ghost.run), state(original), `Mismatch at tick ${tick}`)
  }
  return original
}

test('the published original race still finishes with the advertised score', () => {
  const token = '1_zGUW4CmHUWmJUU-B2D0GWSqEoGWWqEsFUuEoDoB4DW-BauB8EwFUU2BYgCaqBkFmDqBWWWacgBqDgBWqDauBcY'
  const ghost = ghostFor('2026-12-17', 'daily', token)
  for (let tick = 0; tick < 8000 && !ghost.run.done; tick++) ghost.step()
  const { version, done, score, bells, maxChain, stars } = ghost.run
  assert.deepEqual({ version, done, score, bells, maxChain, stars },
    { version: 1, done: 'finish', score: 13300, bells: 42, maxChain: 15, stars: 182 })
})

test('both course versions replay every tick through the last life', () => {
  for (const version of [1, 2]) {
    const run = replay('2026-12-17', 'daily', [150, 165, 188, 345, 380, 505], 8000, version)
    assert.ok(run.bells >= 2 && run.done)
  }
})

test('replay preserves tick zero, simultaneous presses and multi-character gaps', () => {
  replay('snow42', 'cozy', [0, 0, 31, 63, 1086, 2110], 2300)
  assert.ok(replay('snow42', 'play', []).done)
})

test('invalid, truncated and oversized replays are ignored', () => {
  for (const token of [null, undefined, '', '5_A', '1_!', '1_g', '1_gA', '1_ggggggB',
    '1______fB', '2_g', '2_!', '2_gA', '1_' + 'A'.repeat(1199)]) {
    assert.equal(ghostFor('snow42', 'play', token), null)
  }
  for (const ticks of [[-1], [2, 1], [1.5], [2 ** 30], Array(1199).fill(0)]) {
    assert.equal(encodeReplay(ticks), '')
  }
  const largest = encodeReplay(Array(1198).fill(0))
  assert.equal(largest.length, 1200)
  assert.ok(ghostFor('snow42', 'play', largest))
})

test('650+ input v4 runs compress within the 1,200-char budget and replay identically', () => {
  const inputs = []
  let tick = 20
  for (let i = 0; i < 660; i++) {
    tick += 18 + (i % 7) * 5
    inputs.push(i % 5 === 0 ? { tick, dive: true } : tick)
  }
  const token = encodeReplay(inputs, 4)
  assert.ok(token.startsWith('4_.'), `expected compact v4 token, got ${token.slice(0, 8)}`)
  assert.ok(token.length <= 1200, `expected <= 1200 chars, got ${token.length}`)

  const original = new Run('long650', 'cozy', undefined, 4)
  const ghost = ghostFor('long650', 'cozy', token)
  assert.ok(ghost)
  const state = r => [r.version, r.x, r.y, r.vy, r.score, r.hearts, r.stars,
    r.bells, r.maxChain, r.perfects, r.delivered, r.flights, r.done]
  const lastTick = inputs.at(-1).tick ?? inputs.at(-1)
  let next = 0
  for (let t = 0; t <= lastTick + 30 && !original.done; t++) {
    while (next < inputs.length && (inputs[next].tick ?? inputs[next]) === t) {
      if (inputs[next].dive) original.down()
      else original.press()
      next++
    }
    original.step()
    ghost.step()
    assert.deepEqual(state(ghost.run), state(original), `Mismatch at tick ${t}`)
  }
})

test('compact v4 decoder validates malformed tokens and returns empty when even compact overflows', () => {
  const valid650 = encodeReplay(Array.from({ length: 650 }, (_, i) => i * 25), 4)
  assert.ok(valid650.startsWith('4_.') && valid650.length <= 1200)
  for (const bad of [
    '4_.',
    '4_.A',
    '4_.AA!',
    valid650.slice(0, -1),
    valid650 + 'A',
    '4_.A' + 'A'.repeat(1198),
  ]) {
    assert.equal(ghostFor('snow42', 'play', bad), null, `expected null for ${bad.slice(0, 12)}`)
  }
  // Flip a padding bit if the final character has trailing padding bits.
  const padded = encodeReplay(Array.from({ length: 651 }, (_, i) => i * 25), 4)
  assert.ok(padded.startsWith('4_.'))
  // 651 jumps * 7 bits = 4557 bits -> 4557 % 6 = 3 bits used, 3 trailing zero padding bits.
  const digits = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
  const lastIdx = digits.indexOf(padded.at(-1))
  const corruptedPad = padded.slice(0, -1) + digits[lastIdx | 1]
  assert.equal(ghostFor('snow42', 'play', corruptedPad), null)

  // Truly massive 1,500-input run cannot fit in 1,200 chars even compacted.
  const huge = Array.from({ length: 1500 }, (_, i) => ({ tick: i * 40, dive: i % 3 === 0 }))
  assert.equal(encodeReplay(huge, 4), '')
})
