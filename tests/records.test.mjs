import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../public/run.js'
import { ghostFor } from '../public/ghost.js'

const day = '2026-12-17'
let saved = JSON.stringify({ stars:142, scarf:2, best:5432, daily:{[day]:1900} })
Object.defineProperty(globalThis, 'localStorage', { value:{
  getItem:key=>key==='hearthstep.v1' ? saved : null,
  setItem:(key, value)=>{ assert.equal(key,'hearthstep.v1'); saved=value }
}})
const { prior, profile, results, updateRoute, save } = await import('../public/records.js')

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
