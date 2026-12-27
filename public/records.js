// Save only a single race per route. Never mix original challenge scores
// with the new courses. Cosmetics and the lifetime high score survive both.
import { encodeReplay, validReplay } from './ghost.js'
import { Run, FINISH, scarves } from './run.js'

const key = 'hearthstep.v1'
export let persistent = true
export const profile = {
  stars:0, best:0, muted:false, scarf:0, daily:{}, motion:false, hideGhost:false,
  cleanBest:0, cleanRace:null,
  village:[], pin:-1, trail:true,
  routes:{}, farthest:0, chain:0, aurora:false
}
const count = n => Number.isSafeInteger(n) && n>=0 ? n : 0
const fields = obj => obj && typeof obj==='object' && !Array.isArray(obj) ? Object.entries(obj) : []
export const routeKey = r => r.version+'-'+r.mode+'-'+r.seed

// A valid JSON save may still contain damaged fields. Recover independent
// rewards and records even if a different part of the save is unreadable.
function restore(stored) {
  for(const [key,value] of fields(stored)) {
    if(!Object.hasOwn(profile,key)) continue
    if(typeof profile[key]==='number') profile[key]=count(value)
    if(typeof profile[key]==='boolean' && typeof value==='boolean') profile[key]=value
  }
  if(profile.scarf>scarves.length) profile.scarf=0
  profile.pin=Number.isInteger(stored?.pin) && stored.pin>=0 && stored.pin<12 ? stored.pin : -1
  if(Array.isArray(stored?.village)) profile.village=stored.village.slice(0,12).map(count)
  for(const [day,score] of fields(stored?.daily)) {
    if(/^\d{4}-\d{2}-\d{2}$/.test(day)) profile.daily[day]=count(score)
  }
  for(const [key,record] of fields(stored?.routes)) {
    const match=/^([1-4])-(play|daily)-(.+)$/.exec(key)
    if(!match || !record || typeof record!=='object') continue
    const [,v,mode,seed]=match
    if(mode==='play' ? !/^[a-z0-9]{6}$/i.test(seed) : !/^\d{4}-\d{2}-\d{2}$/.test(seed)) continue
    const version=Number(v)
    const token=validReplay(record.token,version) ? record.token : null
    const score=count(record.score)
    profile.routes[key]={
      score, distance:count(record.distance), finished:record.finished===true,
      gifts:Array.isArray(record.gifts) ? record.gifts.slice(0,9).map(g=>g===true) : [],
      token, replayScore:token ? count(record.replayScore) || score : 0
    }
    if(token && mode==='play') considerRace({version,mode,seed})
  }
}

function considerRace({version,mode,seed}) {
  const field=version===4?'cleanRace':'bestRoute'
  const best=profile[field]
  const race={version,mode,seed}
  if(!best || profile.routes[routeKey(race)].replayScore>profile.routes[routeKey(best)].replayScore) {
    profile[field]=race
  }
}

try {
  restore(JSON.parse(localStorage.getItem(key)))
} catch { persistent = false }

export function save() {
  try {
    localStorage.setItem(key, JSON.stringify(profile))
    persistent = true
  } catch { persistent = false }
}

export function prior(r) {
  const record=profile.routes[routeKey(r)]
  const oldScore=r.version===1 && r.mode==='daily' ? profile.daily[r.seed] : 0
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
  const best = profile.bestRoute
  if (best && profile.routes[routeKey(best)]?.token) return best
  for(const version of [4,2,1]) {
    const daily={mode:'daily',seed:day,version}
    if(profile.routes[routeKey(daily)]?.token) return daily
  }
  return null
}

export function updateRoute(r, ticks, completed) {
  if(r.cozy || r.practice) return
  const k=routeKey(r)
  const record=prior(r)
  // The highest score may be too long to replay. Keep the best encodable
  // run independently, including when it comes after a higher score.
  if(completed && ticks.length && (!record.token || r.score>record.replayScore)) {
    const token=encodeReplay(ticks,r.version)
    if(token) {
      record.token=token
      record.replayScore=r.score
    }
  }
  if(completed && r.score>record.score) {
    record.score=r.score
    record.distance=r.meters
    record.finished=r.done==='finish'
    if(r.daily && r.version===1) profile.daily[r.seed]=r.score
    if(!r.daily && r.strict) profile.cleanBest=Math.max(profile.cleanBest,r.score)
    if(!r.daily && !r.strict) profile.best=Math.max(profile.best,r.score)
  }
  if(r.daily && r.version>=2) {
    record.gifts=r.banked.slice()
    if(record.gifts.filter(Boolean).length===9) profile.aurora=true
  }
  profile.routes[k]=record
  if(!r.daily && record.token) considerRace(r)
  // Keep daily finds and records. Bound storage for potentially long replays
  // and one-off endless courses.
  const routes=Object.keys(profile.routes)
  if(routes.length>64) {
    const keep=profile.bestRoute && routeKey(profile.bestRoute)
    const current=profile.cleanRace && routeKey(profile.cleanRace)
    const old=routes.find(id=>id!==k && id!==keep && id!==current && id.includes('-play-'))
    if(old) delete profile.routes[old]
    const today='-daily-'+new Date().toISOString().slice(0,10)
    const recordings=routes.filter(id=>profile.routes[id]?.token && !id.endsWith(today) && id!==k && id!==keep && id!==current)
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

export function giftClue(r) {
  if(!r.daily || r.version===1) return ''
  let index=0
  while(r.banked[index]) index++
  if(index>=9) return ''
  // The run can end before the missing gift has even been generated.
  // Read its position from a separate copy of the same day's course.
  const layout=new Run(r.seed,'daily',undefined,r.version)
  layout.x=FINISH
  layout.generate()
  const gift=layout.items.find(i=>i.type==='gift' && i.index===index)
  return (gift.low?'Stay low':'Follow the bells')+' for the gift at '+Math.round(gift.x/10)+'\u00a0m.'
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
