import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../public/run.js'
import { ghostFor } from '../public/ghost.js'

const day = '2026-12-17'
let saved = JSON.stringify({ stars:142, scarf:2, best:5432, daily:{[day]:1900} })
let failWrite = false
Object.defineProperty(globalThis, 'localStorage', { value:{
  getItem:key=>key==='hearthstep.v1' ? saved : null,
  setItem:(key, value)=>{
    assert.equal(key,'hearthstep.v1')
    if (failWrite) throw new Error('QuotaExceededError')
    saved=value
  }
}})
const { prior, profile, results, updateRoute, save, shareDetails, homeRace } = await import('../public/records.js')

test('existing wardrobe and scores survive with separate records per course version', () => {
  assert.deepEqual([profile.stars, profile.scarf, profile.best], [142, 2, 5432])
  assert.equal(prior(new Run(day,'daily',undefined,1)).score, 1900)
  assert.equal(prior(new Run(day,'daily')).score, 0)
})

test('gifts from a lower score and a restart are banked without replacing the best scoring ghost', async () => {
  const first = new Run(day,'daily')
  first.banked = [true,true,true]
  first.bonus = 3200
  first.maxChain = 5
  results(first, [10,50])
  const ghost = prior(first).token
  const retry = new Run(day,'daily')
  retry.banked = [...prior(retry).gifts,true,true,true]
  retry.bonus = 1800
  retry.x = 2500
  retry.maxChain = 8
  const highs = results(retry,[10])
  assert.deepEqual([highs.score,highs.chain,highs.distance], [false,true,true])
  assert.equal(profile.aurora,false)
  retry.banked.push(true,true,true)
  updateRoute(retry,[],false)
  save()
  const reloaded = await import('../public/records.js?reload')
  assert.equal(reloaded.profile.aurora,true)
  assert.equal(reloaded.prior(retry).gifts.filter(Boolean).length,9)
  assert.equal(reloaded.prior(retry).token,ghost)
  assert.equal(reloaded.prior(retry).score,3200)
  assert.deepEqual(reloaded.prior(new Run('2026-12-18','daily')).gifts,[])
})

test('a player can collect every gift and finish with all three hearts', () => {
  const g = ghostFor(day,'daily','2_0GhB0B5B0BhI2HrIlD1C2B1FpFgB-EzB1D8C6G5B5DerB2BuDgEXqB1BsDqFmHpFXqBwETsB5CwBzC6De0D5G3EemB2EY2DUtBuD')
  for(let tick=0;tick<8000 && !g.run.done;tick++) g.step()
  const {score,hearts,gifts,done,perfects} = g.run
  assert.deepEqual({score,hearts,gifts,done,perfects},
    {score:11695,hearts:3,gifts:9,done:'finish',perfects:9})
})

test('cozy practice stays outside personal bests and shared race records', () => {
  const r = new Run('cozy00','cozy')
  const previous = JSON.stringify(profile)
  r.maxChain = 30
  r.bonus = 9000
  results(r, [55])
  assert.equal(JSON.stringify(profile), previous)
})

test('a record run can be raced from home after reload and more than 64 new courses', async () => {
  const record = new Run('high01','play')
  record.bonus = 7400
  results(record,[12,32,90])
  for(let i=0;i<80;i++) {
    const other = new Run('sn'+String(i).padStart(4,'0'),'play')
    other.bonus = 4100
    results(other,[0,9])
  }
  const fresh = await import('../public/records.js?later')
  const target = fresh.homeRace(day)
  assert.deepEqual(target,{seed:'high01',version:2,mode:'play'})
  assert.equal(fresh.prior(target).score,7400)
  assert.ok(ghostFor(target.seed,target.mode,fresh.prior(target).token))
})

test('650+ input v4 runs save a valid ghost and oversized runs never overwrite a saved ghost with null', () => {
  const first = new Run('longv4', 'play', undefined, 4)
  first.bonus = 3000
  results(first, [20, 55, 90])
  const initialToken = prior(first).token
  assert.match(initialToken, /^4_/)

  // 650-input v4 run exceeds standard varint budget (~1300 chars) but fits via compact encoding.
  const inputs650 = Array.from({ length: 650 }, (_, i) => i % 4 === 0 ? { tick: i * 25, dive: true } : i * 25)
  const second = new Run('longv4', 'play', undefined, 4)
  second.bonus = 9500
  results(second, inputs650)
  const compactToken = prior(second).token
  assert.ok(compactToken && compactToken.startsWith('4_.') && compactToken.length <= 1200)
  assert.ok(ghostFor('longv4', 'play', compactToken))

  // Ultra-long 1,500-input run cannot fit even compacted: score updates, prior ghost is preserved.
  const hugeInputs = Array.from({ length: 1500 }, (_, i) => ({ tick: i * 40, dive: i % 3 === 0 }))
  const third = new Run('longv4', 'play', undefined, 4)
  third.bonus = 24000
  results(third, hugeInputs)
  assert.equal(prior(third).score, 24000)
  assert.equal(prior(third).token, compactToken)
  assert.deepEqual(homeRace(day), { version: 4, mode: 'play', seed: 'longv4' })

  // Brand-new route with an unencodable run updates cleanBest score without replacing cleanRace with a tokenless route.
  const fourth = new Run('nolink', 'play', undefined, 4)
  fourth.bonus = 99000
  results(fourth, hugeInputs)
  assert.equal(profile.cleanBest, 99000)
  assert.equal(prior(fourth).token, null)
  assert.deepEqual(homeRace(day), { version: 4, mode: 'play', seed: 'longv4' })
})

test('shareDetails never claims a race link was copied without a valid ghost token', () => {
  const run = new Run('shr001', 'play', undefined, 4)
  run.bonus = 12000

  const inputs650 = Array.from({ length: 650 }, (_, i) => i * 24)
  const withGhost = shareDetails('https://hearthstep.mistystep.io', '/', run, inputs650)
  assert.equal(withGhost.hasGhost, true)
  assert.match(withGhost.url, /[?&]ghost=4_./)
  assert.equal(withGhost.copiedText, 'Race link copied!')
  assert.equal(withGhost.fallbackText, 'Copy this race link')

  const hugeInputs = Array.from({ length: 1500 }, (_, i) => ({ tick: i * 40, dive: i % 3 === 0 }))
  const tooLong = shareDetails('https://hearthstep.mistystep.io', '/', run, hugeInputs)
  assert.equal(tooLong.hasGhost, false)
  assert.doesNotMatch(tooLong.url, /[?&]ghost=/)
  assert.doesNotMatch(tooLong.copiedText, /race link/i)
  assert.doesNotMatch(tooLong.fallbackText, /race link/i)

  const noInputs = shareDetails('https://hearthstep.mistystep.io', '/', run, [])
  assert.equal(noInputs.hasGhost, false)
  assert.doesNotMatch(noInputs.url, /[?&]ghost=/)
  assert.doesNotMatch(noInputs.copiedText, /race link/i)
  assert.doesNotMatch(noInputs.fallbackText, /race link/i)
})

test('malformed localStorage JSON on boot recovers persistent = true on the next successful write', async () => {
  const backup = saved
  try {
    saved = '{corrupted json'
    const mod = await import('../public/records.js?corrupt-boot')
    assert.equal(mod.persistent, false)
    assert.equal(mod.profile.stars, 0)

    // Still false if writing continues to fail.
    failWrite = true
    mod.save()
    assert.equal(mod.persistent, false)

    // Recovers cleanly to true as soon as storage accepts a write.
    failWrite = false
    mod.profile.stars = 19
    mod.save()
    assert.equal(mod.persistent, true)
    assert.equal(JSON.parse(saved).stars, 19)

    // Subsequent reload sees healed storage with persistent = true.
    const healed = await import('../public/records.js?corrupt-healed')
    assert.equal(healed.persistent, true)
    assert.equal(healed.profile.stars, 19)

    // Non-object JSON values never pollute profile keys.
    saved = '[1,2,3]'
    const arrMod = await import('../public/records.js?array-boot')
    assert.equal('0' in arrMod.profile, false)
  } finally {
    failWrite = false
    saved = backup
  }
})
