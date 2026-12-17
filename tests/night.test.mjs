import test from 'node:test'
import assert from 'node:assert/strict'
import {Run} from '../public/run.js'
import {encodeReplay,ghostFor} from '../public/ghost.js'
import {goal,quests,litCount,track} from '../public/village.js'
import {trial} from './night.mjs'

test('the published sleigh race replays nine deliveries, two flights and one charm',()=>{
  const g=ghostFor('m4p4nk','play','3_kNwB0BoCxB8DsC0F8JtE4GgLwBwBxBpGgI0Z5F8E8JgJwBwBxB8GkKwBwBxB0DsJkChC8G4GkIkJkGsE8C9C0MwBwB4DlDsD8B')
  for(let t=0;t<10000 && !g.run.done;t++) g.step()
  const {score,meters,delivered,flights,cleanFlights,rings,charms,perfects,done}=g.run
  assert.deepEqual({score,meters,delivered,flights,cleanFlights,rings,charms,perfects,done},
    {score:19347,meters:752,delivered:9,flights:2,cleanFlights:2,rings:6,charms:1,perfects:17,done:'fall'})
})

test('dive signals and jump signals can be simultaneous and never affect legacy races',()=>{
  const inputs=[0,0,{tick:1,dive:true},36,{tick:36,dive:true},151,177]
  const g=ghostFor('sleet1','play',encodeReplay(inputs,3))
  const r=new Run('sleet1','play',undefined,3)
  for(let t=0;t<1200;t++){
    for(const p of inputs) if((p.tick??p)===t) p.dive?r.down():r.press()
    r.step()
    g.step()
    assert.deepEqual([r.x,r.y,r.vy,r.score,r.plunging],
      [g.run.x,g.run.y,g.run.vy,g.run.score,g.run.plunging])
  }
  for(const v of [1,2]){
    const old=new Run('sleet1','play',undefined,v)
    old.press()
    old.down()
    assert.equal(old.vy,-255)
    assert.equal(old.dive,null)
  }
})

test('only one parcel can reach each house, even on repeated input',()=>{
  const r=new Run('test00','play',undefined,3)
  r.down()
  assert.equal(r.delivered,0)
  for(let i=0;i<450 && !r.chimney;i++) {
    if(i===205)r.press()
    r.step()
  }
  const house=r.chimney
  assert.ok(house)
  for(let i=0;i<55;i++){r.down();r.step()}
  assert.ok(house.lit)
  assert.equal(r.delivered,1)
  assert.equal(r.charge,1)
  assert.equal(r.cost,3)
})

test('all twelve village houses are attainable through ordinary controls on one seed',()=>{
  const profile={village:[],pin:8}
  assert.equal(goal(profile),8)
  for(const policy of ['deliver','air','stomp']){
    const {r}=trial(0,policy,1500)
    track(r,profile)
    assert.deepEqual(track(r,profile),[])
  }
  const dark=quests.filter((q,i)=>profile.village[i]!==q[3])
  assert.deepEqual(dark,[])
  assert.equal(litCount(profile),12)
  assert.equal(goal(profile),-1)
})

test('Cozy has infinite lives, steady flight cost, and six introductory houses',()=>{
  const r=trial(0,'deliver',1250,'cozy').r
  assert.ok(r.flights>=3 && !r.wyrm)
  assert.equal(r.cost,3)
  assert.equal(r.hearts,3)
  const profile={village:[]}
  track(r,profile)
  assert.ok(litCount(profile)>0 && profile.village.length<=6)
})

test('flight exit restores a usable landing even after ignoring every wreath',()=>{
  const {inputs}=trial(0,'deliver',180)
  const g=ghostFor('eve000','play',encodeReplay(inputs,3))
  let flew=false
  for(let t=0;t<3600 && !g.run.done;t++){
    g.step()
    if(g.run.flight)flew=true
    else if(flew)break
  }
  assert.ok(flew && g.run.floor && g.run.airStep && g.run.shield>0)
  assert.equal(g.run.cleanFlights,0)
})

test('the village cannot earn a delivery or a flight while idle',()=>{
  for(let i=0;i<60;i++) {
    const r=new Run(String(i),'play',undefined,3)
    for(let t=0;t<5000&&!r.done;t++) r.step()
    assert.equal(r.done,'fall')
    assert.equal(r.delivered+r.flights+r.stars,0)
  }
})

test('holding a five-bell chain until a house pays only once and survives replay',()=>{
  let rewarded=false
  for(let i=0;i<15 && !rewarded;i++){
    const {r,inputs}=trial(i,'carry')
    if(!r.specials)continue
    const ghost=ghostFor(r.seed,r.mode,encodeReplay(inputs,3))
    while(!ghost.run.done && ghost.run.meters<720)ghost.step()
    assert.ok(ghost.run.maxChain>=5)
    assert.equal(ghost.run.specials,r.specials)
    assert.equal(ghost.run.score,r.score)
    rewarded=true
  }
  assert.ok(rewarded)
})
