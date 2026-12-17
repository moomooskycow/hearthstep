import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../public/run.js'
import { updateNight } from '../public/delivery.js'
import { encodeReplay, ghostFor } from '../public/ghost.js'
import { profile, results, prior } from '../public/records.js'
import { track } from '../public/village.js'
import { trial } from './night.mjs'

for(const mode of ['play','daily']) {
  test(mode+' ends at the first missed roof, even with rush and protection',()=>{
    const events=[]
    const r=new Run(mode==='daily'?'2026-12-17':'eve000',mode,e=>events.push(e),4)
    r.shield=r.rush=5
    for(let i=0;i<500 && !r.falling;i++) r.step()
    assert.equal(r.falling,true)
    assert.equal(r.meters,26)
    const before=[r.score,r.x,r.stars,r.bells,r.gifts]
    const y=r.y
    for(let i=0;i<100;i++){ r.press(); r.down(); r.step() }
    assert.equal(r.done,'fall')
    assert.ok(r.y>y)
    assert.deepEqual([r.score,r.x,r.stars,r.bells,r.gifts],before)
    assert.equal(r.hearts,3)
    assert.equal(events.filter(e=>e==='drop').length,1)
    assert.ok(!events.includes('rescue'))
  })
}

test('edge grace accepts an intentional late jump, with no automatic jump',()=>{
  const r=new Run('eve000','play',undefined,4)
  while(r.floor) r.step()
  for(let i=0;i<6;i++) r.step()
  assert.ok(r.coyote>0)
  r.press()
  for(let i=0;i<120 && !r.floor;i++) r.step()
  assert.equal(r.floor?.id,1)
  assert.ok(!r.falling)
})

test('only Cozy and archived rules rescue the player',()=>{
  for(const [mode,version] of [['cozy',4],['play',3],['daily',2]]) {
    let rescues=0
    const r=new Run('eve000',mode,e=>{ if(e==='rescue') rescues++ },version)
    for(let i=0;i<1000;i++) r.step()
    assert.ok(rescues>=2)
    if(r.cozy) assert.deepEqual([r.done,r.hearts],[undefined,3])
    else assert.ok(r.hearts<3)
  }
})

test('progressive spans, increasing wyrm targets and a two-lap ghost replay',()=>{
  const {r,inputs}=trial(0,'deliver',1550,'play',4)
  assert.ok(r.meters>=1550 && !r.done)
  const ghost=ghostFor(r.seed,r.mode,encodeReplay(inputs,4))
  const first={}, needs=new Set(), speeds=[]
  for(let i=0;i<20000 && ghost.run.x<r.x;i++){
    ghost.step()
    const g=ghost.run
    speeds[g.leg]??=g.speed
    if(g.wyrm) needs.add(g.wyrm.need)
    for(const p of g.roofs) if(p.wide) first[p.wide]??=p.edge
  }
  assert.ok(first[1]>=2400 && first[1]<4800)
  assert.ok(first[2]>=7200 && first[2]<14400)
  assert.ok(speeds[6]>speeds[3] && speeds[3]>speeds[0])
  assert.deepEqual([...needs],[3,4])
  const state=g=>[g.x,g.y,g.score,g.charms,g.hearts,g.delivered,g.flights,g.done]
  assert.deepEqual(state(ghost.run),state(r))
})

test('practice can be won or lost and never earns a record or a Village light',()=>{
  const before=JSON.stringify(profile)
  for(const policy of ['deliver',500]) {
    const {r,inputs}=trial(0,policy,300,'practice',4)
    assert.equal(r.done,policy===500?'escaped':'charmed')
    if(r.done==='charmed') assert.equal(r.perfects,3)
    else assert.ok(r.perfects<3 && r.meters>=200)
    assert.deepEqual(track(r,profile),[])
    results(r,inputs)
    assert.equal(JSON.stringify(profile),before)
  }
})

test('sleigh pauses the wyrm. An escape costs a heart, even during a shield',()=>{
  const r=new Run('eve000','play',undefined,4)
  r.x=4800
  updateNight(r,1)
  assert.deepEqual([r.wyrm.left,r.wyrm.need],[2000,3])
  r.flight={}
  updateNight(r,900)
  assert.equal(r.wyrm.left,2000)
  r.flight=null
  r.shield=1
  updateNight(r,2000)
  assert.equal(r.hearts,2)
  assert.equal(r.wyrm,null)
  r.x=12000
  updateNight(r,1)
  assert.equal(r.wyrm.need,4)
  r.hearts=1
  updateNight(r,2001)
  assert.equal(r.done,'frost')
})

test('gold dashes alone count and the charm pays once',()=>{
  const r=new Run('eve000','play',undefined,4)
  r.x=19200
  r.encounters=2
  updateNight(r,0)
  assert.equal(r.wyrm.need,5)
  r.hearts=1
  r.t=r.lastAction=110
  const bell=gold=>{
    const item={x:r.x,y:r.y-14,type:'bell'}
    r.dash={gold:gold?item:null,timing:'Early'}
    r.collect(item,r.y)
  }
  bell(false)
  assert.equal(r.wyrm.reason,'Early')
  assert.equal(r.wyrm.hits,0)
  for(let i=0;i<4;i++) bell(true)
  assert.equal(r.hearts,1)
  const before=r.bonus
  bell(true)
  assert.equal(r.bonus-before,2500+150+6*50)
  bell(true)
  assert.deepEqual([r.hearts,r.wyrm.hits,r.charms],[2,5,1])
})

test('classic and strict daily races share only gift finds',()=>{
  const old=new Run('2026-12-20','daily',undefined,2)
  const current=new Run(old.seed,'daily',undefined,4)
  assert.deepEqual(old.roofs,current.roofs)
  old.banked=[true,false]
  old.bonus=2300
  results(old,[1,20])
  assert.deepEqual(prior(current).gifts,[true])
  assert.equal(prior(current).score,0)
  current.banked=[true,true]
  current.bonus=200
  results(current,[4])
  assert.deepEqual(prior(old).gifts,[true,true])
  assert.equal(prior(old).score,2300)
  assert.equal(prior(current).score,200)
  assert.match(prior(current).token,/^4_/)
  assert.match(prior(old).token,/^2_/)
})

test('the two published single-fall races reproduce their final scores',()=>{
  const races=[
    ['eve000','play','4_kNwB0BoCxB8GoMwBwBxBsEoCgMwBhCsIwO1OgHoNwBwBkCxB8HoOwBxMoGoOwBwBxB8GkOkM0DsIwBlDsNwBwB4DpD4D8H0H0C8BxB',[21381,761,1,0,'fall']],
    ['2026-12-17','daily','4_oNiCoDyDoDiQsP2QqGqFsDqLyKgC8JmDqH4F0NyDyH8B2CsD8GgIuB0CqD4G0KsOyKuB0CgJmB4CyFgDmF0H8BoHyNuJ8BsCsJwBsHoB6C8G',[11675,720,0,9,'finish']]
  ]
  for(const [seed,mode,token,expected] of races) {
    const ghost=ghostFor(seed,mode,token)
    for(let tick=0;tick<10000 && !ghost.run.done;tick++) ghost.step()
    const r=ghost.run
    assert.deepEqual([r.score,r.meters,r.charms,r.gifts,r.done],expected)
  }
})
