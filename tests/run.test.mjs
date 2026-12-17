import test from 'node:test'
import assert from 'node:assert/strict'
import { FINISH, LEG, Run, STEP } from '../public/run.js'

function advance(run, until, seconds = 2) {
  for (let n = 0; n < seconds / STEP && !run.done && !until(); n++) run.step()
  assert.ok(until(), `Timed out or stopped at ${run.meters} m (${run.done || 'running'})`)
}

test('a challenge link recreates the route beyond the first screen', () => {
  function play(seed) {
    const run = new Run(seed, 'cozy')
    advance(run, () => run.x > LEG * 2, 60)
    const { roofs, items, score } = run
    return { roofs, items, score }
  }
  const route = play('EVE123')
  assert.deepEqual(play('EVE123'), route)
  assert.notDeepEqual(play('EVE124').roofs, route.roofs)
})

test('the opening stars award points once and the first two bells chain in midair', () => {
  const events = []
  const run = new Run('NOEL', 'daily', type => events.push(type))
  advance(run, () => run.x >= 100)
  assert.equal(run.stars, 3)
  assert.equal(run.score, run.meters + 30)
  assert.equal(run.target, null)

  advance(run, () => run.x >= 150)
  run.press()
  advance(run, () => run.x >= 165)
  assert.ok(run.vy < 0)
  for (const count of [1, 2]) {
    assert.equal(run.target?.type, 'bell')
    run.press()
    assert.ok(run.dash)
    assert.equal(run.airStep, false)
    advance(run, () => run.bells === count)
    assert.equal(run.chain, count)
    assert.equal(run.airStep, true)
    assert.ok(!run.dash && !run.floor && run.vy < 0)
  }
  assert.deepEqual(events.filter(type => type !== 'star'), ['jump', 'dash', 'bell', 'dash', 'bell'])
  assert.equal(run.score, run.meters + run.stars * 10 + 50 + 100)
  advance(run, () => !!run.floor)
  assert.equal(run.chain, 0)
  assert.equal(run.maxChain, 2)
})

test('a jump just after the roof edge still takes off without spending the air step', () => {
  const run = new Run('LATE', 'daily')
  const edge = run.floor.end
  advance(run, () => run.x > edge + 8, 3)
  assert.ok(!run.floor && run.vy > 0)
  run.press()
  assert.ok(run.vy < 0 && run.airStep && !run.dash)
})

test('an untargeted air step cannot be repeated until landing', () => {
  const run = new Run('EARLY', 'daily')
  run.press()
  advance(run, () => run.t > .12)
  assert.equal(run.target, null)
  run.press()
  advance(run, () => !run.dash)
  assert.ok(!run.floor && !run.airStep)
  run.press()
  run.step()
  assert.ok(!run.dash && !run.airStep)
  advance(run, () => !!run.floor)
  assert.ok(run.airStep)
})

test('an unattended run ends and repeated input cannot change the result', () => {
  const run = new Run('SNOW', 'endless')
  advance(run, () => !!run.done, 60)
  assert.ok(['fall', 'coal'].includes(run.done))
  assert.equal(run.hearts, 0)
  const end = [run.x, run.y, run.t, run.score, run.done]
  run.press()
  run.step()
  assert.deepEqual([run.x, run.y, run.t, run.score, run.done], end)
})

test('cozy rescues missed jumps and keeps going past the daily finish', () => {
  let rescues = 0
  const run = new Run('SNOW', 'cozy', type => { if (type === 'rescue') rescues++ })
  advance(run, () => run.x > FINISH + 100, 80)
  assert.ok(rescues > 0)
  assert.equal(run.hearts, 3)
  assert.ok(!run.done)
})

test('the daily route is winnable with timed button presses through all three districts', () => {
  const milestones = []
  const run = new Run('2026-12-17', 'daily', (type, x, y, leg) => {
    if (type === 'milestone') milestones.push(leg)
  })
  // Use only what a player sees: a nearby edge, coal or an available bell.
  for (let tick = 0; tick < 70 / STEP && !run.done; tick++) {
    const coal = run.items.some(item => item.type === 'coal' && !item.gone &&
      item.x > run.x && item.x - run.x < 44)
    if (run.target || (run.floor && (run.floor.end - run.x < 24 || coal))) run.press()
    run.step()
  }
  assert.equal(run.done, 'finish', `Stopped at ${run.meters} m`)
  assert.deepEqual(milestones, [1, 2])
  assert.ok(run.x >= FINISH && run.hearts > 0 && run.bells > 0)
})

test('rescue protection never carries an idle fox through successive gaps', () => {
  for(let i=0; i<150; i++) {
    const r = new Run(String(i), 'daily')
    advance(r, () => !!r.done, 60)
    assert.notEqual(r.done, 'finish')
  }
})
