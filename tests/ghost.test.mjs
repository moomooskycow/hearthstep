import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../public/run.js'
import { encodeReplay, ghostFor } from '../public/ghost.js'

function replay(seed, mode, presses, limit = 8000) {
  const original = new Run(seed, mode)
  const token = encodeReplay(presses)
  assert.match(token, /^[a-zA-Z0-9_-]+$/)
  const ghost = ghostFor(seed, mode, token)
  const state = r => [r.x, r.y, r.vy, r.score, r.hearts, r.stars, r.bells, r.done]
  for (let tick = 0; tick < limit && !original.done; tick++) {
    for (const press of presses) if (press === tick) original.press()
    original.step()
    ghost.step()
    assert.deepEqual(state(ghost.run), state(original), `Mismatch at tick ${tick}`)
  }
  return original
}

test('replay matches every tick from the first two bells to the final score', () => {
  const run = replay('2026-12-17', 'daily', [150, 165, 188, 345, 380, 505])
  assert.ok(run.bells >= 2 && run.done)
})

test('replay preserves tick zero, simultaneous presses and multi-character gaps', () => {
  replay('snow42', 'cozy', [0, 0, 31, 63, 1086, 2110], 2300)
  assert.ok(replay('snow42', 'play', []).done)
})

test('invalid, truncated and oversized replays are ignored', () => {
  for (const token of [null, undefined, '', '2_A', '1_!', '1_g', '1_gA', '1_ggggggB',
    '1______fB', '1_' + 'A'.repeat(1199)]) {
    assert.equal(ghostFor('snow42', 'play', token), null)
  }
  for (const ticks of [[-1], [2, 1], [1.5], [2 ** 30], Array(1199).fill(0)]) {
    assert.equal(encodeReplay(ticks), '')
  }
  const largest = encodeReplay(Array(1198).fill(0))
  assert.equal(largest.length, 1200)
  assert.ok(ghostFor('snow42', 'play', largest))
})
