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
  for (const token of [null, undefined, '', '3_A', '1_!', '1_g', '1_gA', '1_ggggggB',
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
