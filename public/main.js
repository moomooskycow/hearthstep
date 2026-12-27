import {ghostFor} from './ghost.js'
import {Run, STEP, FINISH, districts, scarves} from './run.js'
import {render, burst, prepareFirstRoof} from './stage.js'
import {icon} from './pixel.js'
import {drawFox} from './fox.js'
import {quests,track,litCount,goal,paintHouse} from './village.js'
import {audio} from './music.js'
import { profile, persistent, prior, homeRace, save, results, updateRoute, shareDetails, giftClue, lesson, deliveriesLeft, pointsShort, cozyResultCopy, scoreResultCopy, heartsMeta, motionLabel } from './records.js'

const $ = id => document.getElementById(id)
const panel = $('panel')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const touch = matchMedia('(pointer: coarse)')
const today = () => new Date().toISOString().slice(0,10)

const wardrobeColors=[...scarves,['Aurora','#59fbc2']]
function dye() {
  if(profile.scarf<scarves.length || profile.motion || motion.matches) return wardrobeColors[profile.scarf][1]
  const green=Math.round(194+57*Math.cos(time*3))
  const blue=Math.round(195+60*Math.sin(time*3))
  return '#56'+green.toString(16)+blue.toString(16)
}

const query = new URLSearchParams(location.search)
const requested=query.get('ghost')?.match(/^([1234])_/)?.[1] || query.get('v')
const courseVersion=requested==='4' ? 4 : requested==='3' && !query.get('route')?.includes('-') ? 3 : requested==='2' ? 2 : 1
const challengeSeed = query.get('route') || ''
const challenge = /^[a-z0-9]{6}$|^\d{4}-\d{2}-\d{2}$/i.test(challengeSeed)
  ? { seed:challengeSeed, mode:challengeSeed.includes('-')?'daily':'play',
      score:Math.min(99999999,Math.max(0,Math.floor(Number(query.get('beat')) || 0))) } : null

let state = 'home', run, bank, time = 0, last = performance.now(), accumulated = 0
let bannerUntil = 0, frameTime = 0, flashUntil = 0, endTime = 0, challengeRun = false
let tick = 0, presses = []
let resumeTime = 0, lastLives = -1, recordRace
const action = (name, label, cls='') => `<button data-do="${name}" class="${cls}">${label}</button>`
const mark = name => `<i data-icon="${name}"></i>`
const row = (...children) => `<div class="row">${children.join('')}</div>`
const format = value => value.toLocaleString('en-US')

function icons() {
  for(const i of document.querySelectorAll('i[data-icon]')) i.replaceWith(icon(i.dataset.icon))
}

function announce(text, duration=1.7) {
  $('banner').textContent=text
  bannerUntil=run.t+duration
}

function feedback(type,x,y,n) {
  if(type==='drop') {
    bannerUntil=0
  } else if(type==='frost') {
    if(!run.practice) announce(run.strict?'Charm it or lose a heart':'Chain gold dashes',2.2)
  } else if(type==='ward') {
    announce(n+' of '+run.wyrm.need+' gold dashes!',.63)
  } else if(type==='charm') {
    announce('Wyrm charmed!   +2,500'+(run.hearts>run.beforeCharm?'   +1 heart':''),1.55)
  } else if(type==='escape') {
    announce(run.strict?'Wyrm escaped!   −1 heart':'The wyrm escaped!',1.65)
    if(run.strict) flashUntil=run.t+.26
  } else if(type==='light'||type==='express') {
    announce((type==='express'?'Air delivery  +':'Delivered  +')+format(run.lastDelivery),1)
  } else if(type==='flight') {
    announce('Sleigh ride!',1.12)
  } else if(type==='sweep') {
    announce('Perfect flight!   +750',1.28)
  } else if(type==='return') {
    if(n<3) announce(n+'/3 wreaths   ·   '+run.cost+' deliveries to fly',1.45)
  } else if(type==='milestone' && !run.flight && !run.wyrm) {
    const stage=n%3
    announce(run.strict && run.night ? (stage===1?'Evergreen   ·   Dash across blue gaps':stage===2?'Dawnspire   ·   Frost Wyrm':'Lap '+(1+n/3)+'   ·   Double gaps ahead') : districts[stage],1.65)
  } else if(type==='star' && !run.practice) {
    profile.stars=bank+n
    const unlock=scarves.find(s=>s[2]===profile.stars)
    if(unlock) {
      announce(unlock[0]+' scarf unlocked!')
      audio.fx('unlock')
      save()
    }
  } else if(type==='gift') {
    if(run.daily) {
      const i=run.prizes.length-1
      const fresh=!run.banked[i]
      run.banked[i]=true
      if(fresh) {
        const earned=profile.aurora
        updateRoute(run,presses,false)
        save()
        if(!earned && profile.aurora) {
          run.unlocked=true
          audio.fx('unlock')
        }
        announce(run.unlocked?'Aurora scarf unlocked!':run.banked.filter(Boolean).length+'/9 gifts   +500',1)
      } else announce('Gift   +500',.85)
    } else announce('Gift '+n+'   +500',.85)
  } else if(type==='bell'||type==='perfect') {
    if(n>profile.chain && n>=4 && !run.celebrated && !run.cozy && !run.wyrm) {
      run.celebrated=true
      announce('Best chain!  ×'+n,1)
    }
  } else if(type==='hurt') {
    flashUntil=run.t+.26
    announce(run.hearts?'Hit! −1 heart':'',.9)
  } else if(type==='heart') announce('Heart collected',.85)
  audio.fx(type==='heart'?'unlock':type,n)
  burst(type,x,y,n)
}

function soundControls() {
  for(const el of document.querySelectorAll('[data-do=mute]')) {
    el.title=profile.muted?'Turn sound on':'Mute sound'
    el.setAttribute('aria-label',el.title)
    el.replaceChildren(icon(profile.muted?'mute':'sound'))
  }
}
let dayTimer
function updateHomeRace() {
  const day=today()
  recordRace=homeRace(day)
  $('trophy').hidden=!!recordRace
  $('raceLabel').parentElement.hidden=!recordRace
  if(recordRace) {
    $('raceLabel').textContent=(recordRace.version<4?'Classic  ':recordRace.mode==='play'?'Race best  ':'Race daily  ')+format(prior(recordRace).replayScore)
  }
  $('best').textContent=format(profile.cleanBest || profile.best)
  const found=prior({mode:'daily',seed:day,version:4}).gifts.filter(Boolean).length
  $('dayCount').textContent=found?found+'/9':''
  // Home can stay open across the Daily reset.
  clearTimeout(dayTimer)
  dayTimer=setTimeout(updateHomeRace, Date.parse(day)+86400000-Date.now())
}
function setView(next) {
  if(state==='pause' || state==='end') last=performance.now()
  clearTimeout(dayTimer)
  state=next
  requestPaint()
  $('home').hidden=state!=='home'
  $('hud').hidden=state==='home'
  document.body.classList.toggle('running',state!=='home')
  if(panel.open) panel.close()
  if (state==='home') {
    run=null
    labelText('litCount',litCount(profile)+'/12')
    paintHouse($('town'),0,true)
    updateHomeRace()
  }
  audio.scene(state==='home'?'menu':state==='running'?(run.practice?'play':run.mode):state)
}

function start(mode, seed, fromFriend=false, version=4) {
  const code=seed || (mode==='daily' ? today() : Math.floor(Math.random()*36**6).toString(36).padStart(6,'0'))
  bank=profile.stars
  run=new Run(code,mode,feedback,version)
  tick=0
  presses=[]
  run.lights=[]
  run.trail=run.night && profile.trail && litCount(profile)===quests.length
  $('hud').classList.toggle('night',run.night)
  $('dive').hidden=!run.night || run.practice
  $('hud').classList.toggle('training',run.practice)
  $('hud').classList.toggle('strict',run.strict)
  const previous=prior(run)
  run.banked=previous.gifts.slice()
  run.beganWith=run.banked.slice()
  run.ghost=(fromFriend && ghostFor(code,mode,query.get('ghost'))) || ghostFor(code,mode,previous.token)
  run.hideGhost=profile.hideGhost
  if(!previous.finished && previous.distance) run.marker=previous.distance*10
  challengeRun=fromFriend
  setView('running')
  last=performance.now()
  accumulated=bannerUntil=flashUntil=resumeTime=0
  lastLives=-1
  $('progress').hidden=!run.daily && (!run.night || !run.strict || run.practice)
  $('giftCount').hidden=version===1
  $('banner').textContent=''
  if(!run.strict && !run.cozy) announce('Classic   ·   Falls cost a heart',1.85)
  else if(fromFriend) announce('Beat '+format(challenge.score)+' points',2)
  else if(run.ghost && !run.hideGhost) announce('Your ghost   ·   '+format(previous.replayScore),1.55)
  else if(run.practice) announce('Practice   ·   3 gold dashes',1.45)
  else if(run.daily) announce('720\u00a0m · One fall ends the run · Hearts absorb hits',2.1)
  else if(run.strict) announce('One fall ends the run · Hearts absorb hits',2.1)
  else if(run.night) announce(run.cozy?'Cozy   ·   Unlimited rescues':'3 deliveries launch your sleigh',1.85)
  else if(run.cozy) announce('Cozy   ·   Unlimited rescues',1.7)
  updateHud()
}

function labelText(id, value) {
  const el=$(id)
  if(el.textContent!==String(value)) el.textContent=value
}
function updateHud() {
  const r=run
  labelText('meter',r.daily ? r.meters+'/720\u00a0m' : r.meters+'\u00a0m')
  labelText('points',format(r.score))
  labelText('stars',r.stars)
  $('starCounter').setAttribute('aria-label',r.stars+(r.stars===1?' star':' stars'))
  if(!$('progress').hidden) $('progress').firstElementChild.style.width=
    Math.min(100,(r.daily?r.x:r.x%FINISH)/FINISH*100)+'%'
  if(r.hearts!==lastLives) {
    lastLives=r.hearts
    $('lives').replaceChildren(...Array.from({length:r.cozy?1:r.hearts},()=>icon('heart')))
    if(r.cozy) $('lives').append('∞')
    const meta=heartsMeta(r)
    labelText('livesRule',meta.tag)
    $('heartsRow').setAttribute('aria-label',meta.label)
    $('heartsRow').title=meta.label
  }
  audio.mood(r.leg,r.rush>0 || !!r.flight)
  $('hud').classList.toggle('flying',!!r.flight)
  if(r.night) {
    const unlocked=track(r,profile)
    if(unlocked.length) {
      r.lights.push(...unlocked)
      save()
    }
    labelText('presents',r.flight ? r.flight.hits+'/3' : r.charge+'/'+r.cost)
    labelText('presentLabel',r.flight ? 'wreaths' : 'deliveries')
    $('giftCount').setAttribute('aria-label',r.flight ? r.flight.hits+' of 3 wreaths' : r.charge+' of '+r.cost+' deliveries to fly')
    $('dive').classList.toggle('ready',!!r.chimney)
    const name=r.flight?'Down':r.chimney?'Deliver':'Dive'
    const dive=$('diveLabel')
    if(dive.textContent!==name) {
      dive.textContent=name
      $('dive').setAttribute('aria-label',name)
    }
  }
  if(r.version>1 && !r.night) {
    const found=r.daily ? r.banked.filter(Boolean).length : r.gifts
    labelText('presents',r.daily ? found+'/9' : r.gifts)
    labelText('presentLabel',r.daily ? 'gifts' : found===1 ? 'gift' : 'gifts')
    $('giftCount').setAttribute('aria-label',r.daily ? found+' of 9 gifts' : found+(found===1?' gift':' gifts'))
  }
  const label=touch.matches?'Tap anywhere':'Space'
  const target=r.target
  const nearGift=r.items.find(i=>!i.gone && i.type==='gift' && i.x>r.x && i.x-r.x<260)
  const lessonOpen=r.bells<2 && r.t<5
  let hint=''
  r.cue=''
  if(r.saveWindow) r.cue=touch.matches?'Tap anywhere!':'Dash!'
  else if(r.floor && r.x>164 && r.x<239) r.cue=touch.matches?'Tap to jump!':'Jump!'
  else if(target && lessonOpen && !r.gold && !r.wyrm) r.cue=touch.matches?'Tap anywhere!':'Dash!'
  if(r.rush>0) hint='Star rush   ×2   '+Math.ceil(r.rush)+'s'
  else if(nearGift?.low && !r.banked[nearGift.index] && r.x<nearGift.x-75) hint='Stay low for the gift'
  else if(lessonOpen && r.floor) hint=label+' to jump'
  else if(lessonOpen && r.airStep) hint=r.bells?(touch.matches?'Bell charged! Tap anywhere to dash':'Bell charged! Dash again'):(touch.matches?'Tap anywhere to dash':'Again to dash')
  else if(r.version>1 && !r.perfects && r.bells>1 && r.t<14) hint='Dash on gold   +150'
  else if(challengeRun) hint='Target   '+format(challenge.score)
  else if(r.ghost && !r.hideGhost) {
    const diff=r.score-r.ghost.run.score
    hint='Ghost   '+(diff>0?'+':'')+format(diff)
  }
  if(r.night) {
    if(r.flight) {
      r.cue=''
      hint=r.x>r.flight.end-105 ? 'Landing…' : (touch.matches?'Tap anywhere':'Space')+' to rise   ·   Down to dip'
    } else if(r.chimney) {
      r.cue=touch.matches?'Tap Deliver!':'↓ Deliver!'
      hint=r.charge+1===r.cost?'Deliver to fly!':touch.matches?'Tap the Deliver button':'Press ↓ or S to deliver'
    } else if(!r.practice && !r.delivered && r.x>252 && r.x<455) {
      hint=touch.matches?'Tap Dive at the chimney':'Press ↓ or S to dive at the chimney'
    } else if(!hint && r.delivered && !r.ghost && !challengeRun) {
      hint=deliveriesLeft(r.cost-r.charge,true)
    }
  }
  if(r.strict && !r.practice && r.night && !r.flight && !r.chimney && !hint && r.x<1500) hint=deliveriesLeft(r.cost-r.charge,false)
  const span=r.crossing
  if(span && r.items.some(i=>i.type==='bell' && !i.gone && i.x>Math.max(r.x,span.edge) && i.x<span.x)) {
    hint=span.wide===2?'Long gap   ·   Chain both bells':r.floor?'Blue arrows   ·   Jump, then dash':'Blue gap   ·   Dash to the bell'
    if(r.floor && span.edge-r.x<56) r.cue=touch.matches?'Tap to jump!':'Jump!'
    else if(target) r.cue=touch.matches?'Tap anywhere!':'Dash!'
  }
  const chase=r.wyrm && !r.wyrm.resolved && !r.flight
  $('hud').classList.toggle('frost',!!chase)
  $('wyrmHud').hidden=!chase
  if(chase) {
    const d=r.wyrm
    const key=d.need+'-'+d.hits
    if($('marks').dataset.key!==key) {
      $('marks').dataset.key=key
      $('marks').replaceChildren(...Array.from({length:d.need},(_,i)=>{
        const bell=icon('bell')
        bell.classList.toggle('hit',i<d.hits)
        return bell
      }))
    }
    labelText('rangeText',(d.need-d.hits)+' gold left   ·   '+Math.ceil(d.left/10)+'\u00a0m')
    $('remaining').style.width=(100*d.left/d.range)+'%'
    // Retire the last hit's feedback as soon as the next gold window opens.
    const missed=r.t-d.miss<.76 && (!target || target.x-r.x>76)
    hint=missed?'Last bell   ·   '+d.reason:'Dash when the bell frame turns gold'
    if(r.gold) r.cue=touch.matches?'Tap now!':'Dash now!'
    else if(r.saveWindow) r.cue=touch.matches?'Tap to clear!':'Clear gap!'
    else if(target) r.cue=target.x-r.x>76?'Wait…':'Late'
    else if(r.floor && r.floor.end-r.x<58) r.cue=touch.matches?'Tap to jump!':'Jump!'
    if(r.practice && r.floor && r.x<160) hint=label+' to jump near the edge'
  }
  if(r.falling) {
    r.cue=''
    hint='Missed the roof'
  }
  let combo=r.flight?'':r.chain ? '×'+r.chain+'  '+(r.chain===1?'bell':'bells') : ''
  if(!combo && !r.flight && r.strict && r.night && !r.practice && !r.falling && r.meters>=40) {
    const next=['Blue gaps','Frost Wyrm','Lap '+(Math.floor(r.leg/3)+2)][r.leg%3]
    combo=next+' in '+((r.leg+1)*240-r.meters)+'\u00a0m'
  }
  if(r.airBonus && !r.practice) {
    const bonus='+'+format(r.airBonus)+' delivery'
    if(chase) hint+=' · '+bonus
    else combo+=' · '+bonus
  }
  labelText('combo',chase?'':combo)
  labelText('hint',hint)
  $('hint').classList.toggle('rush',!chase && r.rush>0)
  if(r.t>bannerUntil) labelText('banner','')

  $('stage').style.backgroundColor=r.t<flashUntil?'#ff244226':''
}

function modal(title,html,close=true,cls='') {
  const exit=close?'<button class="square" aria-label="Close" data-do="close">'+mark('close')+'</button>':''
  panel.innerHTML=`<div class="panel${cls?' '+cls:''}"><h2 id="heading">${title}</h2>${html}${exit}</div>`
  icons()
  soundControls()
  if(!panel.open) panel.showModal()
  panel.scrollTop=0
  const primary=panel.querySelector('.ruby') || panel.querySelector('[aria-pressed=true]')
  primary?.focus({preventScroll:true})
}
function wyrmIntro() {
  modal('Frost Wyrm',`
    <div class="drill">${mark('bell')}<span>Ready</span>${mark('bell')}<span>Dash!</span></div>
    <p>Jump near the roof edge. When the frame around a bell turns <b>gold</b>, ${touch.matches?'tap again':'press Space again'} to dash.</p>
    <p>Land <b>3 gold dashes in 200\u00a0m</b> to charm the wyrm. Blue dashes refill your dash but don’t count.</p>
    <p class="stakes">In Play, a charm earns 2,500 points and restores one missing heart. An escape costs a heart.</p>
    <p>Practice won’t affect your records.</p>
    ${action('practice','Start practice','ruby')}`)
}
function practiceEnd(r) {
  const win=r.done==='charmed'
  const hits=r.perfects
  const tip=win?'You charmed the Frost Wyrm. Find it in Play after 480\u00a0m.':
    r.done==='fall'?'A fall ends the run. Jump just before the edge, then dash to the bell.':
    'Wait for the four corners to turn gold, then dash. A blue hit still recharges your dash.'
  modal(win?'Wyrm charmed!':r.done==='fall'?'Missed the roof':'Wyrm escaped',`
    <div class="lessonBells">${[0,1,2].map(i=>'<span class="'+(i<hits?'hit':'')+'">'+mark('bell')+'</span>').join('')}</div>
    <b>${hits}/3 gold dashes</b><p>${tip}</p>
    ${action('retry','Practice again','ruby')}
    ${row(action('play','Start full run'),action('home','Home'))}`,false)
  audio.fx(win?'finish':'loss')
}

function motionControl() {
  const m=motionLabel(motion.matches,profile.motion)
  if(m.system) {
    return `<button class="motion-btn system" data-do="motion" disabled aria-pressed="true" title="Reduced motion is enabled by your system preference">Motion: <b>Reduced</b> <span class="motion-src">(System)</span></button>`
  }
  return `<button class="motion-btn" data-do="motion" aria-pressed="${m.reduced}">Motion: <b>${m.reduced?'Reduced':'Full'}</b></button>`
}

function help() {
  modal('How to play',`
    <p class="lead"><b>${touch.matches?'Tap anywhere':'Space or click'}</b> to jump · <b>${touch.matches?'Tap again':'Press again'}</b> to dash · <b>Land or dive</b> on coal to stomp</p>
    <p class="line">${mark('gift')}<span><b>Deliveries:</b> ${touch.matches?'Tap Dive':'Press ↓ or S'} at green chimneys. 3 deliveries launch a sleigh.</span></p>
    <p class="line">${mark('bell')}<span><b>Bells:</b> Refill your dash; gold adds +150. Deliver with 5+ bells for a big bonus.</span></p>
    <p class="line">${mark('star')}<span><b>Sleigh:</b> ${touch.matches?'Tap anywhere':'Press Space'} to rise. Catch all 3 wreaths for +750 and a heart.</span></p>
    <p class="line">${mark('gift')}<span><b>Daily Run:</b> 9 gifts carry over on retry. Collect all 9 to unlock Aurora.</span></p>
    <p class="line">${mark('moon')}<span><b>Rules:</b> Falls end Play &amp; Daily. Hearts absorb coal &amp; Wyrm hits. Cozy rescues falls.</span></p>
    <div class="row help-actions">${action('learn','Practice Frost Wyrm')}${motionControl()}</div>
    ${action('play','Play','ruby')}`,true,'guide')
}

function village(selected=goal(profile)) {
  const index=selected<0?11:selected
  const [name,task,,need]=quests[index]
  const progress=profile.village[index] || 0
  const total=litCount(profile)
  const awake=progress>=need
  if(!awake) { profile.pin=index;save() }
  const plots=quests.map(([title,,,value],i)=>{
    const done=profile.village[i]>=value
    return `<button data-do="house" class="${done?'awake':''}" data-index="${i}" aria-pressed="${index===i}" aria-label="${title}${done?', lit':''}">
      <canvas aria-hidden="true" width="44" height="32"></canvas></button>`
  })
  modal('Village   '+total+'/12',`
    <div id="villageGrid">${plots.join('')}</div>
    <p id="task"><b>${name}   ·   ${awake?'Lit!':progress+'/'+need}</b><br>${task}${index>=6?' in Play':''}</p>
    ${index===10?action('learn','Practice the Frost Wyrm'):''}
    ${total===12?action('trail','Stardust trail   ·   '+(profile.trail?'On':'Off')):'<div class="nextgoal">Light all 12 to unlock a stardust trail.</div>'}
    ${action('play','Play','ruby')}`)
  panel.querySelectorAll('#villageGrid canvas').forEach((canvas,i)=>{
    paintHouse(canvas,i,profile.village[i]>=quests[i][3])
  })
  if(selected>=0) panel.querySelector('[aria-pressed=true]').focus({preventScroll:true})
}

function nightCard(r) {
  const target=goal(profile)
  const last=r.lights.at(-1)
  const lit=last!==undefined ? quests[last][0]+' lit!' : r.specials?'Top delivery bonus!':r.flights?r.rings+(r.rings===1?' wreath':' wreaths'):deliveriesLeft(r.cost-r.charge,true)
  const next=target<0?'Stardust trail unlocked!':quests[target][1]+(target>=6?' in Play':'')
  return `<div class="litgoals">${lit}   ·   Village ${litCount(profile)}/12</div>
    <div class="nextgoal">${next}</div>`
}

function wardrobe() {
  const options=wardrobeColors.map(([name,color,cost],i)=>{
    const special=i===scarves.length
    const locked=special?!profile.aurora:profile.stars<cost
    return `<button data-do="wear" class="${special?'aurora':''}" data-index="${i}" aria-pressed="${i===profile.scarf}" ${locked?'disabled':''}>
      <canvas width="15" height="15" data-dye="${color}"></canvas>
      ${locked?(special?'9 daily gifts • Aurora':cost+' stars'):name}</button>`
  })
  modal('Scarves',`
    <canvas id="preview" width="54" height="42"></canvas>
    <p><b>${wardrobeColors[profile.scarf][0]}</b>  ·  ${format(profile.stars)} stars</p>
    <div id="colors">${options.join('')}</div>
    <p>${persistent?'Keep collecting stars to unlock colors.':'Progress lasts until you close this page.'}</p>
    ${action('close','Done','ruby')}`)
  drawFox($('preview').getContext('2d'),33,40,.7,'idle',dye())
  for(const el of panel.querySelectorAll('[data-dye]')) {
    const ctx=el.getContext('2d')
    ctx.drawImage(icon('scarf'),0,0)
    ctx.globalCompositeOperation='source-atop'
    ctx.fillStyle=el.dataset.dye
    ctx.globalAlpha=.82
    ctx.fillRect(0,0,15,15)
  }
}
function pause() {
  if(state!=='running') return
  save()
  setView('pause')
  const ruleLine=run.wyrm && !run.wyrm.resolved
    ? '<p><b>Frost Wyrm   '+run.wyrm.hits+'/'+run.wyrm.need+'</b><br>Dash on gold bells.'+(run.strict && !run.practice?' Beat the countdown or lose a heart.':'')+'</p>'
    : run.strict
      ? '<p><b>Rules:</b> One fall ends the run. Hearts absorb '+(run.daily?'coal':'coal &amp; Wyrm')+' hits.</p>'
      : run.cozy
        ? '<p><b>Cozy mode:</b> Every fall is rescued. Play sets your Best. Finish here to keep stars &amp; Village lights.</p>'
        : '<p><b>Classic rules:</b> Falls cost a heart.</p>'
  modal('Paused',`
    <div class="summary pause-meta"><span>${run.practice?'Wyrm practice':districts[run.leg%3]}</span><span>${run.meters}\u00a0m</span>${run.night && !run.practice?'<span>'+run.delivered+' delivered</span>':''}</div>
    ${ruleLine}
    <p class="pause-tip">${touch.matches?'Tap anywhere':'Space'} to jump &amp; dash${run.night && !run.practice?' · '+(touch.matches?'Dive':'↓ / S')+' at green chimneys':''}.</p>
    ${profile.chain && !run.cozy && !run.practice?'<p class="pause-best">Bests: '+profile.farthest+'\u00a0m · ×'+profile.chain+' chain</p>':''}
    ${run.ghost?action('ghost',run.hideGhost?'Show ghost':'Hide ghost'):''}
    ${action('resume','Resume','ruby')}
    ${run.cozy?action('endCozy','Finish run','cozy-finish'):''}
    ${row(action('retry','Restart'),action('home','Home'))}`,false)
}
function resume() {
  setView('running')
  resumeTime=.85
  $('banner').textContent='Ready…'
  bannerUntil=run.t+.02
}
function giftRow(r) {
  const count=r.banked.filter(Boolean).length
  const banked=r.beganWith.filter(Boolean).length
  const boxes=Array.from({length:9},(_,i)=>{
    const found=r.beganWith[i] ? 'saved' : r.banked[i] ? 'fresh' : 'lost'
    const status={saved:'banked',fresh:'new',lost:'missing'}[found]
    return '<span class="'+found+'" role="img" aria-label="Gift '+(i+1)+', '+status+'">'+mark('gift')+'</span>'
  })
  return `<div class="parcel-row">${boxes.join('')}</div>
    <div class="goal">${count}/9 gifts · ${r.unlocked?'Aurora unlocked!':count===9?'All gifts found!':'Keep your finds on retry'}</div>
    <div class="gift-key"><span>${count-banked} new</span> · <span>${banked} banked</span> · ${9-count} missing</div>`
}

function finish() {
  endTime=performance.now()
  const r=run
  const high=r.practice?null:results(r,presses)
  setView('end')
  $('hint').textContent=$('combo').textContent=$('banner').textContent=''
  $('stage').style.backgroundColor=''
  if(r.practice) return practiceEnd(r)
  const victory=r.done==='finish'
  const title=victory?'Dawn reached!':r.cozy?'Cozy Run':r.done==='coal'?'Caught by coal':r.done==='frost'?'Wyrm escaped':'Missed the roof'
  const wins=[]
  if(high.score && high.previous) wins.push('score')
  if(high.distance && profile.farthest && high.previous) wins.push('distance')
  if(high.chain && r.maxChain>=2) wins.push('chain')
  let result=scoreResultCopy(r.score,high,wins)
  if(r.cozy) result=cozyResultCopy(r.stars,persistent)
  if(challengeRun) result=r.score>challenge.score?'Challenge won!':r.score===challenge.score?'A tie!':
    pointsShort(challenge.score+1-r.score,'to win')
  const next=scarves.find(s=>s[2]>profile.stars)
  const unlocked=scarves.filter(s=>s[2]>bank && s[2]<=profile.stars).at(-1)
  const starsNeed=next?next[2]-profile.stars:0
  const goal=unlocked?unlocked[0]+' scarf unlocked!':next?
    starsNeed+(starsNeed===1?' star to ':' stars to ')+next[0]+' scarf':'All star scarves unlocked'
  const daily=r.daily && r.version>1
  const clue=giftClue(r)
  const advice=r.strict && (r.done==='fall' || r.done==='frost') ? (r.done==='fall' && (r.meters<35 || r.hearts===3 && r.meters<120)?'One fall ends the run (hearts absorb hits). ':'')+lesson(r) : r.night && r.wyrm && !r.wyrm.resolved ?
    'The wyrm needed '+(r.wyrm.need-r.wyrm.hits)+(r.wyrm.need-r.wyrm.hits===1?' more gold dash.':' more gold dashes.') :
    r.night && !r.delivered && r.missedStack
    ? (touch.matches?'Tap the Dive button':'Press ↓')+' at the green chimney near '+r.missedStack+'\u00a0m.'
    : lesson(r)
  const shareInfo=r.cozy?null:shareDetails(location.origin,location.pathname,r,presses)
  const savedGhost=Boolean(prior(r).token)
  const chase=r.ghost || savedGhost
  const retry=r.cozy?'Play again':challengeRun?'Rematch':chase && !r.hideGhost?'Race my ghost':r.daily?'Retry daily':'Try again'
  const chain=r.maxChain ? '×'+r.maxChain+' chain' : 'No chain'
  modal(title,`
    <div class="stat">${format(r.score)}</div><b>${result}</b>
    <div class="summary">
      <span>${r.meters}${r.daily?' / 720':''}\u00a0m</span>
      <span>${chain}</span>
      <span>${r.night?r.delivered+(r.delivered===1?' home':' homes'):r.version===1 ? r.bells+' bells':r.perfects+' perfect'}</span>
    </div>
    ${advice?'<p class="lesson">'+advice+'</p>':''}
    ${r.night?nightCard(r):daily?giftRow(r):`<div class="track"><span style="width:${next?profile.stars/next[2]*100:100}%"></span></div><div class="goal">${goal}</div>`}
    ${clue?'<div class="clue">'+clue+'</div>':''}
    ${r.night && r.strict && r.encounters>r.charms?action('learn','Practice the Frost Wyrm'):''}
    ${action('retry',retry,'ruby')}
    ${row(
      r.daily?'':action('new','New route'),
      r.cozy?'':action('share',shareInfo.hasGhost?(r.night&&!challengeRun?'Copy link':'Copy race link'):'Copy score link'),
      action('home','Home')
    )}
    <div id="shared" role="status"></div>`,false)
  if(!r.cozy) audio.fx(victory?'finish':'loss')
  if(victory && !motion.matches && !profile.motion) {
    const box=panel.querySelector('.panel')
    for(let j=0;j<28;j++) {
      const spark=icon('star')
      spark.className='spark'
      spark.style.left=(j*37%96)+'%'
      spark.style.animationDelay=(j*.048)+'s'
      box.appendChild(spark)
    }
  }
}

async function share() {
  const info=shareDetails(location.origin,location.pathname,run,presses)
  const output=$('shared')
  try {
    await navigator.clipboard.writeText(info.url)
    output.textContent=info.copiedText
  } catch {
    const input=document.createElement('input')
    input.readOnly=true
    input.value=info.url
    input.setAttribute('aria-label','Challenge link')
    output.replaceChildren(info.fallbackText,input)
    input.select()
  }
}

function dismiss() {
  if(state==='pause') resume()
  else {
    setView('home')
    $('play').focus({preventScroll:true})
  }
}
document.addEventListener('click',event=>{
  const button=event.target.closest('button')
  if(!button || button.disabled) return
  const cmd=button.dataset.do
  if(cmd==='mute'){
    profile.muted=!profile.muted
    audio.mute(profile.muted)
    soundControls()
    save()
    button.blur()
    return
  }
  if(cmd==='dive') {
    if(state==='running' && event.detail===0) leap(true)
    return
  }
  audio.start()
  audio.fx('tap')
  switch(cmd) {
    case 'learn': wyrmIntro();break
    case 'practice':start('practice','lesson');break
    case 'new':start(run.mode);break
    case 'village': village();break
    case 'house': village(Number(button.dataset.index));break
    case 'trail': profile.trail=!profile.trail;save();village(11);break
    case 'play': case 'daily': case 'cozy': start(cmd); break
    case 'record':
      if(recordRace) {
        profile.hideGhost=false
        start(recordRace.mode,recordRace.seed,false,recordRace.version)
      }
      break
    case 'retry': start(run.mode,run.seed,challengeRun,run.version); break
    case 'current': start(challenge.mode,challenge.seed); break
    case 'accept': start(challenge.mode,challenge.seed,true,courseVersion); break
    case 'share': share(); break
    case 'close': dismiss(); break
    case 'help': help(); break
    case 'motion': profile.motion=!profile.motion;save();help();panel.querySelector('[data-do=motion]')?.focus({preventScroll:true});break
    case 'scarves': wardrobe(); break
    case 'wear':
      profile.scarf=Number(button.dataset.index)
      save()
      wardrobe()
      panel.querySelector('[aria-pressed=true]').focus({preventScroll:true})
      break
    case 'pause': pause(); break
    case 'endCozy': run.done='cozy'; finish(); break
    case 'ghost':
      profile.hideGhost=run.hideGhost=!run.hideGhost
      requestPaint()
      button.textContent=run.hideGhost?'Show ghost':'Hide ghost'
      save()
      break
    case 'resume': resume(); break
    case 'home': save(); setView('home'); $('play').focus({preventScroll:true}); break
  }
})
panel.oncancel=e=>{ e.preventDefault(); dismiss() }
function leap(dive=false) {
  resumeTime=0
  audio.start()
  if(presses.length<=4096) presses.push(dive?{tick,dive:true}:tick)
  if(dive) run.down()
  else run.press()
}
document.addEventListener('pointerdown',e=>{
  if(state==='running' && e.button===0 && e.target.closest('#dive')) {
    e.preventDefault()
    leap(true)
    return
  }
  if(state==='running' && e.isPrimary && e.button===0 && !e.target.closest('button,dialog')){
    e.preventDefault()
    leap()
  }
})
document.addEventListener('keydown',e=>{
  if(e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
  if(e.code==='Escape' || e.code==='KeyP') {
    if(state==='running'){ e.preventDefault(); pause() }
    else if(e.code==='KeyP' && state==='pause') resume()
    return
  }
  if(panel.open && (state!=='end' || panel.querySelector('[data-do=practice]'))) return
  if((e.code==='ArrowDown'||e.code==='KeyS') && state==='running' && run.night) {
    e.preventDefault()
    leap(true)
    return
  }
  if(e.code!=='Space' && e.code!=='ArrowUp' && e.code!=='KeyW') return
  if(e.target.closest('button') && state!=='running' && e.target!==panel.querySelector('.ruby')) return
  e.preventDefault()
  if(state==='running') leap()
  else if(state==='home'){audio.start();start('play')}
  else if(state==='end' && performance.now()-endTime>360) start(run.mode,run.seed,challengeRun,run.version)
})
window.addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) pause()
  else if(state==='home') updateHomeRace()
})
window.addEventListener('pagehide',save)
motion.addEventListener('change',()=>{
  if(panel.open && panel.querySelector('[data-do=motion]')) help()
  requestPaint()
})
// Reading the viewport after HUD writes can force layout on every frame.
let ratio=innerWidth/innerHeight
window.addEventListener('resize',()=>{
  ratio=innerWidth/innerHeight
  requestPaint()
})
$('stage').addEventListener('contextrestored',requestPaint)

// The scene freezes behind Pause and results. Wake it for a view change,
// a ghost toggle or a new viewport without starting a second animation loop.
let paintPending=false
function requestPaint() {
  if(paintPending) return
  paintPending=true
  requestAnimationFrame(frame)
}

function frame(now) {
  const dt=Math.max(0,Math.min(.08,(now-last)/1000))
  last=now
  frameTime=state==='running'||state==='home'?dt:0
  time+=frameTime
  if(state==='running') {
    if(resumeTime>0) resumeTime-=dt
    else {
      // Briefly stretch a last-chance save. Ghosts and the player advance
      // on the same simulation clock, even during this slowdown.
      const rescue=!run.strict && run.saveWindow && !profile.motion && !motion.matches
      accumulated+=dt*(rescue?.65:1)
      while(accumulated>=STEP && !run.done) {
        run.step()
        run.ghost?.step()
        tick++
        accumulated-=STEP
      }
      updateHud()
      if(run.done) finish()
    }
  }
  render(run,dye(),time,frameTime,motion.matches||profile.motion,ratio)
  paintPending=false
  if(state==='home'||state==='running') requestPaint()
}
icons()
soundControls()
if(profile.muted) audio.mute(true)
setView('home')
// Every route starts on the same roof. If the player taps immediately
// or the browser lacks idle callbacks, render builds it on demand.
window.requestIdleCallback?.(()=>{
  if(state==='home') prepareFirstRoof(ratio)
})
if(query.get('practice')==='wyrm') {
  wyrmIntro()
  history.replaceState(null,'',location.pathname)
} else if(challenge) {
  modal(courseVersion<4?'Classic race':'A challenge!',`<p>${challenge.mode==='daily'?'Daily Run':'Rooftop Run'} · ${challenge.seed}</p>
    <p>Beat <b>${format(challenge.score)}</b> points on the same route. Scores are unverified.</p>
    ${ghostFor(challenge.seed,challenge.mode,query.get('ghost'))?'<p>Race the ghost of your friend’s run.</p>':''}
    <p>${courseVersion<4?'Original rules. Falls cost a heart and you get a rescue.':'One fall ends the run.'} Jump, then dash to bells.</p>
    ${action('accept','Take the challenge','ruby')}
    ${courseVersion<4?action('current','Play current rules'):''}`)
  history.replaceState(null,'',location.pathname)
}
