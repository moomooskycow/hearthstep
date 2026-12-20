import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../public/run.js'
import { deliveriesLeft, pointsShort, cozyResultCopy, scoreResultCopy, heartsMeta, motionLabel, lesson } from '../public/records.js'

test('delivery milestone labels always name deliveries with correct pluralization', () => {
  assert.equal(deliveriesLeft(3, true), '3 more deliveries to fly')
  assert.equal(deliveriesLeft(1, true), '1 more delivery to fly')
  assert.equal(deliveriesLeft(3, false), '3 deliveries to fly')
  assert.equal(deliveriesLeft(1, false), '1 delivery to fly')
})

test('score deficit copy uses singular point for 1 and plural points otherwise', () => {
  assert.equal(pointsShort(1, 'to beat 26'), '1 point to beat 26')
  assert.equal(pointsShort(2, 'to beat 26'), '2 points to beat 26')
  assert.equal(pointsShort(1, 'to win'), '1 point to win')
  assert.equal(pointsShort(1250, 'to win'), '1,250 points to win')
})

test('hearts rule metadata distinguishes strict hits-only from cozy rescues and classic lives', () => {
  const play = new Run('eve000', 'play', undefined, 4)
  assert.equal(heartsMeta(play).tag, 'Hits only')
  assert.match(heartsMeta(play).label, /one fall ends the run/i)

  const daily = new Run('2026-12-19', 'daily', undefined, 4)
  assert.equal(heartsMeta(daily).tag, 'Hits only')
  assert.match(heartsMeta(daily).label, /one fall ends the run/i)

  const cozy = new Run('eve000', 'cozy', undefined, 4)
  assert.equal(heartsMeta(cozy).tag, 'Rescues')
  assert.match(heartsMeta(cozy).label, /unlimited rescues/i)

  const classic = new Run('eve000', 'play', undefined, 3)
  assert.equal(heartsMeta(classic).tag, 'Lives')
  assert.match(classic.strict ? 'strict' : heartsMeta(classic).label, /falls cost a heart/i)
})

test('motion preference label reflects explicit full, reduced, and system states', () => {
  assert.deepEqual(motionLabel(false, false), { reduced: false, system: false, text: 'Motion: Full' })
  assert.deepEqual(motionLabel(false, true), { reduced: true, system: false, text: 'Motion: Reduced' })
  assert.deepEqual(motionLabel(true, false), { reduced: true, system: true, text: 'Motion: Reduced (System)' })
  assert.deepEqual(motionLabel(true, true), { reduced: true, system: true, text: 'Motion: Reduced (System)' })
})

test('distance tips bind number and meter unit with a non-breaking space', () => {
  const r = new Run('eve000', 'play', undefined, 4)
  r.x = 450
  r.done = 'coal'
  assert.equal(lesson(r), 'At 45\u00a0m you clipped coal. Dash through it or land on top.')
})

test('cozy result copy explicitly states Cozy does not count toward Best', () => {
  assert.equal(cozyResultCopy(4, true), '4 stars saved · Cozy doesn’t count toward Best')
  assert.equal(cozyResultCopy(1, true), '1 star saved · Cozy doesn’t count toward Best')
  assert.equal(cozyResultCopy(12, false), '12 stars · Cozy doesn’t count toward Best')
})

test('score result copy distinguishes new best, tied best, behind best, and first score', () => {
  assert.equal(scoreResultCopy(500, { previous: 200 }, ['score']), 'New best score!')
  assert.equal(scoreResultCopy(26, { previous: 26 }, []), 'Tied your best (26)!')
  assert.equal(scoreResultCopy(25, { previous: 26 }, []), '2 points to beat 26')
  assert.equal(scoreResultCopy(26, { previous: 0 }, []), 'First score!')
})
