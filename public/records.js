// Save only a single race per route. Never mix original challenge scores
// with the new courses. Cosmetics and the lifetime high score survive both.
import { encodeReplay } from './ghost.js'

const key = 'hearthstep.v1'
export let persistent = true
export const profile = {
  stars:0, best:0, muted:false, scarf:0, daily:{}, motion:false, hideGhost:false,
  cleanBest:0, cleanRace:null,
  village:[], pin:-1, trail:true,
  routes:{}, farthest:0, chain:0, aurora:false
}
try {
  const stored = JSON.parse(localStorage.getItem(key))
  if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
    Object.assign(profile, stored)
  }
} catch { persistent = false }

export function save() {
  try {
    localStorage.setItem(key, JSON.stringify(profile))
    persistent = true
  } catch { persistent = false }
}

export const routeKey = (r) => r.version+'-'+r.mode+'-'+r.seed

export function prior(r) {
  const record=profile.routes[routeKey(r)]
  const oldScore=r.version===1 && r.daily ? profile.daily[r.seed] : 0
  const base=record || { score:oldScore||0, distance:0, gifts:[], token:null }
  if(r.mode!=='daily' || r.version===1) return base
  // The daily gift layout is unchanged. Share finds, but never scores,
  // between the classic and single-fall editions.
  const alternate=profile.routes[(r.version===2?4:2)+'-daily-'+r.seed]?.gifts
  if(!alternate?.length) return base
  const gifts=base.gifts.slice()
  alternate.forEach((found,i)=>{if(found) gifts[i]=true})
  return {...base,gifts}
}

export function homeRace(day) {
  const current=profile.cleanRace
  if(current && profile.routes[routeKey(current)]?.token) return current
  const today={mode:'daily',seed:day,version:4}
  if(profile.routes[routeKey(today)]?.token) return today
  const best = profile.bestRoute
  if (best && profile.routes[routeKey(best)]?.token) return best
  const daily = {mode:'daily', seed:day, version:2}
  if (profile.routes[routeKey(daily)]?.token) return daily
  return null
}

export function updateRoute(r, ticks, completed) {
  if(r.cozy || r.practice) return
  const k=routeKey(r)
  const record=prior(r)
  if(completed && r.score>record.score) {
    record.score=r.score
    record.distance=r.meters
    const token=ticks.length ? encodeReplay(ticks, r.version) : ''
    if(token) record.token=token
    record.finished=r.done==='finish'
    if(r.daily && r.version===1) profile.daily[r.seed]=r.score
    if(r.strict && !r.daily && r.score>=profile.cleanBest) {
      profile.cleanBest=r.score
      if(record.token) profile.cleanRace={version:r.version,mode:r.mode,seed:r.seed}
    }
    if(!r.strict && !r.daily && r.score>=profile.best) {
      profile.best=r.score
      if(record.token) profile.bestRoute={version:r.version,mode:r.mode,seed:r.seed}
    }
  }
  if(r.daily && r.version>=2) {
    record.gifts=r.banked.slice()
    if(record.gifts.filter(Boolean).length===9) profile.aurora=true
  }
  profile.routes[k]=record
  // Keep daily finds and records. Bound storage for potentially long replays
  // and one-off endless courses.
  const routes=Object.keys(profile.routes)
  if(routes.length>64) {
    const keep=profile.bestRoute && routeKey(profile.bestRoute)
    const current=profile.cleanRace && routeKey(profile.cleanRace)
    const old=routes.find(id=>id!==k && id!==keep && id!==current && id.includes('-play-'))
    if(old) delete profile.routes[old]
    const recordings=routes.filter(id=>profile.routes[id]?.token && id!==k && id!==keep && id!==current)
    if(recordings.length>48) profile.routes[recordings[0]].token=null
  }
}

export function shareDetails(origin, pathname, r, ticks) {
  const url = new URL(pathname, origin)
  url.searchParams.set('route', r.seed)
  url.searchParams.set('beat', r.score)
  url.searchParams.set('v', r.version)
  const replay = ticks.length ? encodeReplay(ticks, r.version) : ''
  if (replay) url.searchParams.set('ghost', replay)
  const hasGhost = Boolean(replay)
  return {
    url: url.href,
    hasGhost,
    copiedText: hasGhost
      ? 'Race link copied!'
      : ticks.length
        ? 'Score link copied (run too long for ghost replay)'
        : 'Score link copied (no ghost replay)',
    fallbackText: hasGhost
      ? 'Copy this race link'
      : ticks.length
        ? 'Copy this score link (run too long for ghost replay)'
        : 'Copy this score link (no ghost replay)',
  }
}

export function results(r,ticks) {
  const record=prior(r)
  const score=r.daily ? record.score : r.strict ? profile.cleanBest : profile.best
  const highs={
    score:r.score>score, previous:score, route:r.score>record.score,
    distance:r.meters>profile.farthest, chain:r.maxChain>profile.chain
  }
  if(!r.cozy && !r.practice) {
    profile.farthest=Math.max(profile.farthest,r.meters)
    profile.chain=Math.max(profile.chain,r.maxChain)
    updateRoute(r,ticks,true)
  }
  save()
  return highs
}

export function lesson(r) {
  if(r.done==='finish' || r.done==='cozy') return ''
  const point='At '+r.meters+'\u00a0m'
  if(r.done==='coal') return point+' you clipped coal. Dash through it or land on top.'
  if(r.done==='frost') return 'The wyrm took your last heart. Dash when the bell frame turns gold.'
  const miss=r.lastHurt
  if(!miss) return ''
  if(r.strict && miss.wide) return miss.wide===2 ? 'Chain both bells to clear this gap.' : 'Jump at the blue arrows, then dash to the bell.'
  if(r.strict && miss.walked) return 'You ran off the edge. Jump at the last star.'
  if(r.strict && !r.airStep && !miss.dash) return 'A dive over the gap leaves you without a dash.'
  if(!r.airStep && miss.dash) return point+' your dash ran out. Jump closer to the edge.'
  if(miss.early && !miss.dash) return point+' you jumped early. Save a dash for the gap.'
  if(r.airStep && !miss.dash) return point+' you still had a dash. Use it as you fall.'
  if(r.airStep) return 'A bell recharged your dash. Use it again over the gap at '+r.meters+'\u00a0m.'
  return 'Wait for the roof edge at '+r.meters+'\u00a0m.'
}

export function deliveriesLeft(remaining, more=true) {
  const unit = remaining===1 ? 'delivery' : 'deliveries'
  return remaining + (more ? ' more ' : ' ') + unit + ' to fly'
}

export function pointsShort(need, targetText) {
  return need.toLocaleString('en-US') + (need===1 ? ' point ' : ' points ') + targetText
}

export function cozyResultCopy(stars, isPersistent=true) {
  return stars.toLocaleString('en-US') + (stars===1 ? ' star' : ' stars') + (isPersistent ? ' saved' : '') + ' · Cozy doesn’t count toward Best'
}

export function scoreResultCopy(score, high, wins) {
  if(wins.length) return 'New best ' + wins.join(' + ') + '!'
  if(high.previous > 0 && high.previous === score) return 'Tied your best (' + score.toLocaleString('en-US') + ')!'
  if(high.previous > score) return pointsShort(high.previous + 1 - score, 'to beat ' + high.previous.toLocaleString('en-US'))
  return 'First score!'
}

export function heartsMeta(r) {
  if(r.cozy) return { tag:'Rescues', label:'Unlimited rescues in Cozy mode' }
  if(r.strict) return {
    tag:'Hits only',
    label:r.hearts+(r.hearts===1?' hit heart':' hit hearts')+' — absorbs hits, one fall ends the run'
  }
  return {
    tag:'Lives',
    label:r.hearts+(r.hearts===1?' life':' lives')+' — falls cost a heart'
  }
}

export function motionLabel(systemReduced, userReduced) {
  if(systemReduced) return { reduced:true, system:true, text:'Motion: Reduced (System)' }
  return { reduced:!!userReduced, system:false, text:userReduced ? 'Motion: Reduced' : 'Motion: Full' }
}
