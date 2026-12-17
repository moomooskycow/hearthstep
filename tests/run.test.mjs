import test from 'node:test'
import assert from 'node:assert/strict'
import { FINISH, LEG, Run, STEP } from '../public/run.js'
import { encodeReplay, ghostFor } from '../public/ghost.js'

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

test('v1 opening stars award points once and the first two bells chain in midair', () => {
  const events = []
  const run = new Run('NOEL', 'daily', type => events.push(type), 1)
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

test('the dash locks its timing at the press and awards the gold bonus once', () => {
  for (const [distance, gold] of [[90, false], [70, true], [39, false]]) {
    const events = []
    const r = new Run('NOEL', 'daily', name => events.push(name))
    advance(r, () => r.x >= 150)
    assert.equal(r.stars, 0)
    r.press()
    advance(r, () => r.target && r.target.x - r.x <= distance)
    assert.equal(r.gold, gold)
    r.press()
    assert.equal(r.gold, false)
    advance(r, () => r.bells === 1)
    assert.equal(r.perfects, Number(gold))
    assert.equal(r.bonus - r.stars * 10, gold ? 200 : 50)
    assert.deepEqual(events.filter(e => e === 'perfect' || e === 'bell'), [gold ? 'perfect' : 'bell'])
    assert.ok(r.airStep && !r.dash && r.vy < 0)
  }
})

test('three linked bells collect the first high present once and start a rush', () => {
  const events = []
  const r = new Run('NOEL', 'daily', type => events.push(type))
  advance(r, () => r.x >= 155)
  r.press()
  for (let count = 1; count <= 3; count++) {
    advance(r, () => r.gold)
    r.press()
    advance(r, () => r.bells === count)
  }
  assert.deepEqual(events.filter(e => e === 'gift' || e === 'rush'), ['gift', 'rush'])
  assert.equal(r.gifts, 1)
  assert.equal(r.prizes[0], true)
  assert.equal(r.perfects, 3)
  assert.ok(r.rush > 0 && r.rushes === 1 && r.chain === 3)
})

test('each district contains three distinct presents on playable high and low lines', () => {
  const shapes = new Set()
  for (let i = 0; i < 40; i++) {
    const r = new Run('route' + i, 'cozy')
    const gifts = new Map()
    // Inspect the generated items before the cleanup of earlier rooftops.
    for (let x = 0; x < FINISH; x += 500) {
      advance(r, () => r.x >= x, 6)
      for (const g of r.items.filter(i => i.type === 'gift' && i.x < FINISH)) {
        if (gifts.has(g.index)) {
          assert.equal(gifts.get(g.index), g)
          continue
        }
        gifts.set(g.index, g)
        const roof = r.roofs.find(p => p.x <= g.x && g.x <= p.end)
        assert.ok(roof, 'gift must have a roof below it')
        shapes.add(roof.shape)
        assert.equal(Math.floor(g.index / 3), roof.district)
        assert.equal(Math.floor(g.x / LEG), roof.district)
        if (g.low) {
          assert.ok(Math.abs(g.y - (roof.y - 14)) <= 26)
          assert.ok(!r.items.some(i => i.type === 'coal' && i.x >= roof.x && i.x <= roof.end))
        } else {
          assert.ok(r.items.some(i => i.type === 'bell' && i.x < g.x &&
            g.x - i.x < 60 && Math.abs(i.y - g.y) < 30))
        }
      }
    }
    assert.deepEqual([...gifts.keys()], [0, 1, 2, 3, 4, 5, 6, 7, 8])
    for (const district of [0, 1, 2]) {
      const lines = [0, 1, 2].map(slot => gifts.get(district * 3 + slot).low)
      assert.ok(lines.includes(true) && lines.includes(false))
    }
  }
  assert.deepEqual([...shapes].sort(), ['bridge', 'carol', 'fork', 'gallop', 'peal', 'spire', 'steps', 'swoop'])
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
  assert.equal(run.stars, 0)
  assert.equal(run.gifts, 0)
  assert.deepEqual(run.prizes.slice(0, 9), Array(9).fill(false))
  assert.equal(run.nextMiss.index, 0)
  assert.ok(!run.done)
})

// Wait for the bell's gold cue. Spend a spare dash on a falling gap recovery.
function shouldPress(r) {
  if (r.floor) {
    return r.floor.end - r.x < 28 || r.items.some(i =>
      i.type === 'coal' && !i.gone && i.x > r.x && i.x - r.x < 48)
  }
  if (!r.airStep || r.dash) return false
  if (r.target && r.target.x - r.x <= 71) return true
  const aboveRoof = r.roofs.some(p => p.x <= r.x && p.end > r.x + 12)
  return !aboveRoof && r.vy > 0 && r.roofs.some(p =>
    r.y > p.y - 32 && p.x > r.x && p.x - r.x < 76)
}

test('an informed v2 daily run reaches dawn and its ghost repeats the same prize choices', () => {
  const milestones = []
  const presses = []
  const run = new Run('2026-12-17', 'daily', (type, x, y, leg) => {
    if (type === 'milestone') milestones.push(leg)
  })
  let tick = 0, ready = 0
  for (; tick < 70 / STEP && !run.done; tick++) {
    if (tick >= ready && shouldPress(run)) {
      presses.push(tick)
      run.press()
      ready = tick + Math.round(.22 / STEP)
    }
    run.step()
  }
  assert.equal(run.done, 'finish', `Stopped at ${run.meters} m`)
  assert.deepEqual(milestones, [1, 2])
  assert.ok(run.x >= FINISH && run.hearts > 0 && run.perfects > 0)
  assert.equal(run.prizes.length, 9)
  assert.ok(run.gifts > 0)
  assert.equal(run.gifts, run.prizes.filter(Boolean).length)
  const ghost = ghostFor(run.seed, run.mode, encodeReplay(presses))
  for (let t = 0; t < tick; t++) ghost.step()
  for (const key of ['version', 'done', 'score', 't', 'perfects', 'maxChain', 'rushes', 'prizes', 'nextMiss']) {
    assert.deepEqual(ghost.run[key], run[key], key)
  }
})

test('rescue protection never carries an idle fox through successive gaps', () => {
  for(let i=0; i<150; i++) {
    const r = new Run(String(i), 'daily')
    advance(r, () => !!r.done, 60)
    assert.notEqual(r.done, 'finish')
    assert.deepEqual([r.hearts, r.bells, r.gifts, r.stars], [0, 0, 0, 0])
    assert.equal(r.lastHurt.at, r.meters)
  }
})

test('only call for a rescue dash if the current jump would miss the roof', () => {
  const r = new Run('winter','daily')
  r.floor = null
  r.x = r.roofs[1].x-28
  r.y = -40
  r.vy = 100
  assert.equal(r.saveWindow,false)
  r.y = -12
  assert.equal(r.saveWindow,true)
  r.airStep = false
  assert.equal(r.saveWindow,false)
})
