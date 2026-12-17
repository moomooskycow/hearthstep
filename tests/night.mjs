import {Run} from '../public/run.js'

// Deterministic control inputs. No setters for position, pickups or score.
// These strategies can read world coordinates, which a player cannot.
export function trial(id,policy,limit=720,mode='play',version=3) {
  let state=id+123
  const rand=()=> (state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296
  const seed='eve'+String(id).padStart(3,'0')
  const inputs=[]
  const r=new Run(seed,mode,undefined,version)
  let next=0
  for(let tick=0;!r.done && r.meters<limit && tick<54000;tick++){
    if(tick>=next){
      let jump=false, dive=false
      const coal=r.items.some(i=>i.type==='coal'&&!i.gone&&i.x-r.x>0&&i.x-r.x<46)
      const aim=r.target && r.target.x-r.x
      const edge=r.floor && r.floor.end-r.x
      const skip=policy==='carry' && r.chimney && r.chain>=2 && r.chain<5 &&
        r.items.some(i=>i.type==='bell' && i.x>r.chimney.stack && i.x-r.chimney.stack<178)
      const wait=policy==='jitter' ? Math.round(6+rand()*14) : 2
      if(typeof policy==='number') jump=true
      else if(policy==='mixed'){dive=rand()<.33;jump=!dive}
      else if(r.flight) {
        const hoop=r.flight.rings.find(i=>!i.passed)
        if(hoop && hoop.x-r.x<144){
          if(hoop.y< -100) jump=r.y> -106 && r.vy>=-78
          else dive=r.y< -90 && r.vy<55
        }
      } else if(policy==='stomp' && !r.floor && !r.dive && r.items.some(i=>
        i.type==='coal'&&!i.gone&&i.x-r.x>13&&i.x-r.x<55&&r.y<i.y-33)) dive=true
      else if(r.chimney && policy!=='air' && !skip && (!aim || r.chimney.stack-r.x<74 ||
        r.chimney.stack<r.target.x)) dive=true
      else if(r.floor) jump=edge<30||coal
      else jump=r.saveWindow || aim && aim<73
      if(jump||dive){
        inputs.push(dive?{tick,dive:true}:tick)
        if(dive)r.down()
        else r.press()
        const cooldown=policy==='mixed'?22:policy==='jitter'?Math.round(20+rand()*18):24
        next=tick+(typeof policy==='number'?Math.round(policy*.12):cooldown)
      }else next=tick+wait
    }
    r.step()
  }
  if(!r.done && r.meters<limit) throw new Error('Route stalled')
  return {r,inputs}
}

if(import.meta.main) {
  const n=Number(process.argv[2])||180
  const version=Number(process.argv[3])||3
  const rows=[]
  for(const policy of [250,500,650,'mixed','air','jitter','deliver','carry','stomp']){
    const runs=Array.from({length:n},(_,id)=>trial(id,policy,720,'play',version).r)
    const mean=key=>+(runs.reduce((s,r)=>s+r[key],0)/n).toFixed(1)
    rows.push({policy,reached720:runs.filter(r=>r.meters>=720).length,
      meters:mean('meters'),score:mean('score'),homes:mean('delivered'),
      chain:mean('maxChain'),charms:mean('charms'),flights:mean('flights'),
      perfectFlights:mean('cleanFlights'),bonuses:runs.filter(r=>r.specials).length})
  }
  console.table(rows)
}
