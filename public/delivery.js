// Each phrase ends at a chimney. Length, bell height, number of beats
// and rooftop silhouette vary separately. The next phrase is drawn without
// replacement so a run can change cadence without generating noisy jumps.
const phrases = [
  // [span from the previous edge, bell heights, change in elevation]
  [[244,[74,113],0],[284,[85],0]],
  [[285,[],8],[238,[80,113],-12]],
  [[196,[94],-12],[201,[78],-10],[261,[99],12]],
  [[245,[86,110,82],8],[274,[],12]],
  [[325,[82,119],-8],[232,[73],0]],
  [[193,[],8],[195,[83,109],-12],[253,[84],-12]],
  [[230,[93],-12],[314,[73,98,128],8]],
  [[293,[78],12],[204,[],-8],[237,[95],-8]],
  [[218,[80,115],12],[198,[102],-8],[254,[],8]],
  [[245,[],-16],[283,[105,75],14]],
  [[189,[86],10],[226,[],14],[235,[74,105],-16]],
  [[315,[76,105,127],-14],[285,[92],-8]]
]

export function composeNight(r) {
  const pick=n=>Math.floor(r.rand()*n)
  const put=(type,x,y,extra)=>r.items.push({type,x,y,...extra})
  while(r.roofs.at(-1).end < r.x+1500) {
    const bar=r.verse++
    if(!r.deck?.length) r.deck=phrases.map((_,i)=>i)
    const index=bar===0 ? 0 : pick(r.deck.length)
    const shape=r.deck.splice(index,1)[0]
    const steps=r.practice ? [[302,[80,105,80],0]]
      : bar===0 ? [[302,[76,112,88],0]] : phrases[shape]
    for(let j=0;j<steps.length;j++) {
      const [length,notes,dy]=steps[j]
      const p=r.roofs.at(-1)
      const district=Math.floor(p.end/2400)%3
      const level=r.cozy ? 0 : Math.min(6,Math.floor(p.end/1450))
      const last=j===steps.length-1
      const id=p.id+1
      // First span in each phrase after the village. Later circuits ask
      // for a second bell in midair. Keep the landing runway intact.
      const lap=Math.floor(p.end/7200)
      const wide=r.strict && !r.practice && j===0 && p.end>=2400 &&
        (district===1 || (lap>0 && bar%2===0))
      const double=wide && lap>0 && (lap>=2 || bar%2===0)
      const span=wide ? double ? 265+pick(14) : 159+pick(14) : 0
      // Preserve the original draw order for version 3 replays.
      const lengthHere=length+(bar ? pick(23)-11 : 0)
      const gap=span || (bar ? Math.min(length-111,38+level*6+pick(18)) : 42)
      const end=p.end+(wide ? gap+152+pick(45) : lengthHere)
      const x=p.end+gap
      const y=bar ? Math.max(-22,Math.min(22,p.y+dy+pick(9)-4)) : 0
      const top=Math.min(p.y,y)
      const mid=Math.round(p.end+gap/2)
      const center=Math.round((x+end)/2)
      const roof={id,x,y,end,district,shape}
      if(wide) {
        roof.wide=double?2:1
        roof.edge=p.end
        roof.order=++r.wideCount
      }
      r.roofs.push(roof)
      put('star',p.end-24,p.y-42)
      if(wide) {
        put('bell',p.end+70,top-78)
        if(double) put('bell',p.end+166,top-99)
        else if(span>165) put('star',p.end+126,top-94)
      } else if(!notes.length) {
        for(let a=-1;a<=1;a++) put('star',mid+22*a,top-66+a*a*8)
      }
      if(!wide) notes.forEach((h,k)=>put('bell',mid+5+k*78,top-h))
      if(last) {
        // Leave both a launch runway and a wide landing on the far side.
        if(!r.practice) roof.stack=bar ? Math.min(end-67,center+10) : 454
      } else {
        if(!wide && bar>1 && pick(100)<38+level*8) {
          if(district===1) put('coal',center,y-10,{hover:y-8})
          else if(district===2) put('coal',center,y-10,{roll:center,base:y})
          else put('coal',center,y-10)
        } else {
          for(let a=-1;a<=1;a++) put('star',center+a*20,y-49+a*a*9)
        }
      }
      if(!r.practice && !wide && bar && bar%5===0 && !j) put('heart',end-66,y-75)
    }
  }
}

// Commit a dive to a visible chimney or drop straight down to end an arc.
// A late press can still catch the near lip of the stack.
export function chimney(r) {
  if(r.flight || r.dive || r.falling || r.done) return null
  return r.roofs.find(p=>p.stack && !p.lit && r.y<=p.y+16 &&
    p.stack>=r.x-14 && p.stack-r.x<=(r.cozy?128:Math.max(68,107-r.leg*6))) || null
}

export function descend(r) {
  if(r.done || r.dive) return
  if(r.flight) {
    r.vy=227
    r.emit('dive',r.x,r.y)
    return
  }
  const roof=chimney(r)
  if(!roof && (r.floor || r.y>16 || r.plunging)) return
  r.lastAction=r.t
  r.floor=r.dash=null
  r.coyote=r.buffer=0
  if(roof) {
    const duration=Math.max(.15,(roof.stack-r.x)/431,(roof.y-r.y)/630)
    r.dive={roof,from:r.x,to:Math.max(r.x,roof.stack),top:r.y,duration,t:0}
    r.plunging=false
  } else {
    r.plunging=true
    r.vy=388
    r.airStep=false
  }
  r.emit('dive',r.x,r.y-8)
}

function light(r,p) {
  p.lit=true
  r.dive=null
  r.delivered++
  r.charge++
  r.streak++
  r.longest=Math.max(r.longest,r.streak)
  const express=r.chain>=2
  if(express) r.express++
  r.lastDelivery=500+Math.min(r.streak-1,4)*100+(express?300:0)+r.airBonus
  if(r.airBonus) r.specials=(r.specials||0)+1
  r.bonus+=r.lastDelivery
  r.bounce()
  r.chain=0
  r.vy=-254
  r.shield=Math.max(.32,r.shield)
  r.emit(express?'express':'light',p.stack,p.y-21,r.delivered)
  if(r.charge===r.cost) {
    r.charge=0
    const exit=r.x+850
    const roof=r.roofs.find(q=>q.end>exit+94)
    const high=(p.id+r.leg)%2
    const rings=[0,1,2].map((i)=>({
      x:r.x+282+i*222, y:(i+high)%2 ? -139 : -69
    }))
    if(r.flights && !r.cozy) {
      // Opposite, repeated and centre-line gates ask for different
      // corrections. No new random draws can perturb the shared route.
      if(p.id%3===0) rings[1].y=rings[0].y
      if(p.id%3===1) rings[2].y=-104
    }
    r.flight={start:r.x,end:Math.max(exit,roof.x+24),floor:roof,rings,hits:0}
    r.vy=-266
    r.chain=r.rush=0
    r.flights++
    r.emit('flight',r.x,r.y,r.flights)
  }
}

function fly(r,dt) {
  const f=r.flight
  const speed=r.cozy?166:Math.min(268,196+13*r.flights)
  r.x+=dt*speed
  if(r.x>f.end-105) {
    // Glide down to a known safe section of roof.
    const mix=Math.min(1,speed*dt/Math.max(.01,f.end-r.x))
    r.y+=(f.floor.y-r.y)*mix
    if(r.x>=f.end) {
      r.flight=null
      r.floor=f.floor
      r.y=r.floor.y
      r.shield=1
      r.airStep=true
      r.vy=0
      r.emit('return',r.x,r.y,f.hits)
    }
    return
  }
  r.vy=Math.min(229,r.vy+dt*394)
  r.y+=r.vy*dt
  if(r.y < -157) {r.vy=Math.max(0,r.vy);r.y=-157}
  if(r.x-f.start>88 && r.y> -54) { r.y=-54;r.vy=0 }
  for(const hoop of f.rings) {
    if(hoop.passed) continue
    if(Math.abs(r.x-hoop.x)<19 && Math.abs(r.y-hoop.y)<(r.cozy?34:Math.max(20,32-2*r.flights))) {
      hoop.passed=hoop.hit=true
      r.rings++
      r.bonus+=350
      r.emit('ring',hoop.x,hoop.y,++f.hits)
      if(f.hits===3) {
        r.cleanFlights++
        r.hearts=Math.min(r.hearts+1,3)
        r.bonus+=750
        r.emit('sweep',r.x,r.y)
      }
    } else if(r.x>hoop.x+19) hoop.passed=true
  }
}

export function specialMove(r,dt) {
  if(r.flight) fly(r,dt)
  else {
    const d=r.dive
    d.t+=dt
    const phase=Math.min(1,d.t/d.duration)
    const old=r.x
    r.x=d.from+(d.to-d.from)*phase
    r.lead+=r.x-old-r.speed*dt
    r.y=d.top+(d.roof.y-14-d.top)*phase*phase-12*Math.sin(Math.PI*phase)
    if(phase>=1) light(r,d.roof)
  }
}

export function updateNight(r,moved) {
  if(!r.cozy && !r.flight) {
    if(r.wyrm?.resolved) {
      if(r.t-r.wyrm.resolved>1.55) r.wyrm=null
    } else if(r.wyrm) {
      r.wyrm.left-=moved
      if(r.wyrm.left<=0) {
        r.wyrm=null
        if(r.practice) r.done='escaped'
        else if(r.strict) {
          r.hearts--
          r.streak=0
          r.shield=1.05
          if(!r.hearts)r.done='frost'
        }
        r.emit('escape',r.x,r.y)
      }
    } else if(r.practice || r.x>=4800+r.encounters*7200) {
      const range=r.strict?2000:2010
      r.wyrm={left:range,range,hits:0,need:Math.min(5,3+r.encounters),flash:-1,miss:-1,resolved:0}
      r.encounters++
      r.emit('frost',r.x,r.y)
    }
  }
  for(const roof of r.roofs) {
    if(!roof.stack || roof.lit || roof.missed || r.x<=roof.stack+14) continue
    roof.missed=true
    if(!r.flight) {
      r.streak=0
      r.missedStack ??= Math.round(roof.stack/10)
    }
  }
}
