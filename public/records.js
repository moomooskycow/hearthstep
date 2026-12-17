// Save only a single race per route. Never mix original challenge scores
// with the new courses. Cosmetics and the lifetime high score survive both.
import { encodeReplay } from './ghost.js'

const key = 'hearthstep.v1'
export let persistent = true
export const profile = {
  stars:0, best:0, muted:false, scarf:0, daily:{}, motion:false, hideGhost:false,
  village:[], pin:-1, trail:true,
  routes:{}, farthest:0, chain:0, aurora:false
}
try {
  Object.assign(profile, JSON.parse(localStorage.getItem(key)))
} catch { persistent = false }

export function save() {
  try { localStorage.setItem(key, JSON.stringify(profile)) }
  catch { persistent = false }
}

export const routeKey = (r) => r.version+'-'+r.mode+'-'+r.seed

export function prior(r) {
  const record=profile.routes[routeKey(r)]
  const oldScore=r.version===1 && r.daily ? profile.daily[r.seed] : 0
  return record || { score:oldScore||0, distance:0, gifts:[], token:null }
}

export function homeRace(day) {
  const best = profile.bestRoute
  if (best && profile.routes[routeKey(best)]?.token) return best
  const daily = {mode:'daily', seed:day, version:2}
  if (profile.routes[routeKey(daily)]?.token) return daily
  return null
}

export function updateRoute(r, ticks, completed) {
  if(r.cozy) return
  const k=routeKey(r)
  const record=prior(r)
  if(completed && r.score>record.score) {
    record.score=r.score
    record.distance=r.meters
    record.token=ticks.length ? encodeReplay(ticks, r.version) : null
    record.finished=r.done==='finish'
    if(r.daily && r.version===1) profile.daily[r.seed]=r.score
    if(!r.daily && r.score>=profile.best) {
      profile.best=r.score
      profile.bestRoute={version:r.version,mode:r.mode,seed:r.seed}
    }
  }
  if(r.daily && r.version===2) {
    record.gifts=r.banked.slice()
    if(record.gifts.filter(Boolean).length===9) profile.aurora=true
  }
  profile.routes[k]=record
  // Keep daily finds and records. Bound storage for potentially long replays
  // and one-off endless courses.
  const routes=Object.keys(profile.routes)
  if(routes.length>64) {
    const keep=profile.bestRoute && routeKey(profile.bestRoute)
    const old=routes.find(id=>id!==k && id!==keep && id.includes('-play-'))
    if(old) delete profile.routes[old]
    const recordings=routes.filter(id=>profile.routes[id]?.token && id!==k && id!==keep)
    if(recordings.length>48) profile.routes[recordings[0]].token=null
  }
}

export function results(r,ticks) {
  const record=prior(r)
  const score=r.daily ? record.score : profile.best
  const highs={
    score:r.score>score, previous:score, route:r.score>record.score,
    distance:r.meters>profile.farthest, chain:r.maxChain>profile.chain
  }
  if(!r.cozy) {
    profile.farthest=Math.max(profile.farthest,r.meters)
    profile.chain=Math.max(profile.chain,r.maxChain)
    updateRoute(r,ticks,true)
  }
  save()
  return highs
}

export function lesson(r) {
  if(r.done==='finish' || r.done==='cozy') return ''
  const point='At '+r.meters+' m'
  if(r.done==='coal') return point+' you clipped coal. Dash through it or land on top.'
  const miss=r.lastHurt
  if(!miss) return ''
  if(!r.airStep && miss.dash) return point+' your dash ran out. Jump closer to the edge.'
  if(miss.early && !miss.dash) return point+' you jumped early. Save a dash for the gap.'
  if(r.airStep && !miss.dash) return point+' you still had a dash. Use it as you fall.'
  if(r.airStep) return 'A bell recharged your dash. Use it again over the gap at '+r.meters+' m.'
  return 'Wait for the roof edge at '+r.meters+' m.'
}
