import {encodeReplay, ghostFor} from './ghost.js'
import {Run, STEP, FINISH, districts, scarves} from './run.js'
import {render, burst} from './stage.js'
import {icon} from './pixel.js'
import {drawFox} from './fox.js'
import {audio} from './music.js'
import { profile, persistent, prior, homeRace, save, results, updateRoute, lesson } from './records.js'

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
const courseVersion=query.get('v')==='2' || query.get('ghost')?.startsWith('2_') ? 2 : 1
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
  if(type==='milestone') {
    announce(districts[n%3])
  } else if(type==='star') {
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
    if(n>profile.chain && n>=4 && !run.celebrated && !run.cozy) {
      run.celebrated=true
      announce('Best chain!  ×'+n,1)
    }
  } else if(type==='hurt') {
    flashUntil=run.t+.26
    announce(run.hearts?'−1  heart':'',.9)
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
function setView(next) {
  state=next
  $('home').hidden=state!=='home'
  $('hud').hidden=state==='home'
  document.body.classList.toggle('running',state!=='home')
  if(panel.open) panel.close()
  if (state==='home') {
    run=null
    recordRace=homeRace(today())
    $('trophy').hidden=!!recordRace
    $('raceLabel').parentElement.hidden=!recordRace
    if(recordRace) {
      $('raceLabel').textContent=(recordRace.mode==='play'?'Race best  ':'Race daily  ')+format(prior(recordRace).score)
    }
    $('best').textContent=format(profile.best)
    const found=profile.routes['2-daily-'+today()]?.gifts.filter(Boolean).length
    $('dayCount').textContent=found?found+'/9':''
  }
  audio.scene(state==='home'?'menu':state==='running'?run.mode:state)
}

function start(mode, seed, fromFriend=false, version=2) {
  const code=seed || (mode==='daily' ? today() : Math.floor(Math.random()*36**6).toString(36).padStart(6,'0'))
  bank=profile.stars
  run=new Run(code,mode,feedback,version)
  tick=0
  presses=[]
  const previous=prior(run)
  run.banked=previous.gifts.slice()
  run.beganWith=run.banked.slice()
  run.ghost=ghostFor(code,mode,fromFriend ? query.get('ghost') : previous.token)
  run.hideGhost=profile.hideGhost
  if(!previous.finished && previous.distance) run.marker=previous.distance*10
  challengeRun=fromFriend
  setView('running')
  last=performance.now()
  accumulated=bannerUntil=flashUntil=resumeTime=0
  lastLives=-1
  $('progress').hidden=!run.daily
  $('giftCount').hidden=version===1
  $('banner').textContent=''
  if(fromFriend) announce('Beat '+format(challenge.score)+' points',2)
  else if(run.ghost && !run.hideGhost) announce('Your ghost   ·   '+format(previous.score),1.55)
  else if(run.daily) announce('720 m   ·   Find 9 gifts',1.8)
  else if(run.cozy) announce('Cozy   ·   Unlimited lives',1.7)
  updateHud()
}

function labelText(id, value) {
  const el=$(id)
  if(el.textContent!==String(value)) el.textContent=value
}
function updateHud() {
  const r=run
  labelText('meter',r.meters+' m')
  labelText('points',format(r.score))
  labelText('stars',r.stars)
  if(r.daily) $('progress').firstElementChild.style.width=Math.min(100,r.x/FINISH*100)+'%'
  if(r.hearts!==lastLives) {
    lastLives=r.hearts
    $('lives').replaceChildren(...Array.from({length:r.cozy?1:r.hearts},()=>icon('heart')))
    if(r.cozy) $('lives').append('∞')
    $('lives').setAttribute('aria-label',r.cozy?'Unlimited lives':r.hearts+' lives')
  }
  audio.mood(r.leg,r.rush>0)
  if(r.version===2) labelText('presents',r.daily ? r.banked.filter(Boolean).length+'/9' : r.gifts)
  const label=touch.matches?'Tap':'Space'
  const target=r.target
  const nearGift=r.items.find(i=>!i.gone && i.type==='gift' && i.x>r.x && i.x-r.x<260)
  const lessonOpen=r.bells<2 && r.t<5
  let hint=''
  r.cue=''
  if(r.saveWindow) r.cue='Dash!'
  else if(r.floor && r.x>129 && r.x<239) r.cue='Jump!'
  else if(target && lessonOpen && !r.gold) r.cue='Dash!'
  if(r.rush>0) hint='Star rush   ×2   '+Math.ceil(r.rush)+'s'
  else if(nearGift?.low && !r.banked[nearGift.index] && r.x<nearGift.x-75) hint='Stay low for the gift'
  else if(lessonOpen && r.floor) hint=label+' to jump'
  else if(lessonOpen && r.airStep) hint=r.bells?'Bell charged! Dash again':'Again to dash'
  else if(r.version>1 && !r.perfects && r.bells>1 && r.t<14) hint='Dash on gold   +150'
  else if(challengeRun) hint='Target   '+format(challenge.score)
  else if(r.ghost && !r.hideGhost) {
    const diff=r.score-r.ghost.run.score
    hint='Ghost   '+(diff>0?'+':'')+format(diff)
  }
  labelText('combo',r.chain ? '×'+r.chain+'  '+(r.chain===1?'bell':'bells') : '')
  labelText('hint',hint)
  $('hint').classList.toggle('rush',r.rush>0)
  if(r.t>bannerUntil) labelText('banner','')

  $('stage').style.backgroundColor=r.t<flashUntil?'#ff244226':''
}

function modal(title,html,close=true) {
  const exit=close?'<button class="square" aria-label="Close" data-do="close">'+mark('close')+'</button>':''
  panel.innerHTML=`<div class="panel"><h2 id="heading">${title}</h2>${html}${exit}</div>`
  icons()
  soundControls()
  if(!panel.open) panel.showModal()
  panel.scrollTop=0
  const primary=panel.querySelector('.ruby') || panel.querySelector('[aria-pressed=true]')
  primary?.focus({preventScroll:true})
}
function help() {
  modal('How to play',`
    <p><b>${touch.matches?'Tap':'Click or press Space'}</b> to jump. Again to dash.<br>Stomp or dash through coal.</p>
    <p class="line">${mark('bell')}Bells refill your dash. Aim for the gold flash to earn 150 extra points.</p>
    <p class="line">${mark('star')}Link three bells in the air to smash coal and pull in double-value stars. Watch the gaps!</p>
    <p class="line">${mark('gift')}Hunt nine gifts on a Daily Run to earn the Aurora scarf. Finds carry over on retries.</p>
    <p class="line">${mark('moon')}Try Cozy for slower runs and endless lives.</p>
    ${motion.matches?'Reduced motion is on':action('motion',(profile.motion?'Reduced':'Full')+' motion')}
    ${action('play','Play','ruby')}`)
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
  modal('Paused',`
    <p>${districts[run.leg%3]}  ·  ${run.meters} m</p>
    <p>${touch.matches?'Tap':'Space'} to jump. Again to dash.<br>Ring a bell to refill your dash.</p>
    ${profile.chain && !run.cozy?'<p>Personal bests   ·   '+profile.farthest+' m   ·   ×'+profile.chain+' chain</p>':''}
    ${run.ghost?action('ghost',run.hideGhost?'Show ghost':'Hide ghost'):''}
    ${run.cozy?action('endCozy','Finish run'):''}
    ${action('resume','Resume','ruby')}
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
  const boxes=Array.from({length:9},(_,i)=>{
    const found=r.prizes[i] && !r.beganWith[i] ? 'fresh' : r.banked[i] ? 'saved' : 'lost'
    return '<span class="'+found+'">'+mark('gift')+'</span>'
  })
  return `<div class="parcel-row" aria-hidden="true">${boxes.join('')}</div>
    <div class="goal">${count}/9 gifts • ${r.unlocked?'Aurora unlocked!':count===9?'All gifts found!':'Keep your finds on retry'}</div>`
}

function finish() {
  endTime=performance.now()
  const r=run
  const high=results(r,presses)
  setView('end')
  $('hint').textContent=$('combo').textContent=$('banner').textContent=''
  $('stage').style.backgroundColor=''
  const victory=r.done==='finish'
  const title=victory?'Dawn reached!':r.cozy?'Cozy Run':r.done==='coal'?'Caught by coal':'Missed the roof'
  const wins=[]
  if(high.score && high.previous) wins.push('score')
  if(high.distance && profile.farthest && high.previous) wins.push('distance')
  if(high.chain && r.maxChain>=2) wins.push('chain')
  let result=wins.length?'New best '+wins.join(' + ')+'!':high.previous>=r.score?
    format(high.previous+1-r.score)+' points to beat '+format(high.previous):'First score!'
  if(r.cozy) result=format(r.stars)+' stars'+(persistent?' saved':'')
  if(challengeRun) result=r.score>challenge.score?'Challenge won!':r.score===challenge.score?'A tie!':
    format(challenge.score+1-r.score)+' points to win'
  const next=scarves.find(s=>s[2]>profile.stars)
  const unlocked=scarves.filter(s=>s[2]>bank && s[2]<=profile.stars).at(-1)
  const goal=unlocked?unlocked[0]+' scarf unlocked!':next?
    (next[2]-profile.stars)+' stars to '+next[0]+' scarf':'All star scarves unlocked'
  const daily=r.daily && r.version>1
  const miss=daily && r.nextMiss
  const clue=miss ? (miss.low?'Stay low':'Follow the bells')+' for the gift at '+miss.at+' m.' : ''
  const advice=lesson(r) || clue || (r.cozy || r.version===1?'':r.perfects+' perfect dashes. Can you land one more?')
  const chase=r.ghost || high.route && presses.length>0
  const retry=r.cozy?'Play again':challengeRun?'Rematch':chase && !r.hideGhost?'Race my ghost':r.daily?'Retry daily':'Try again'
  const chain=r.maxChain ? '×'+r.maxChain+' chain' : 'No chain'
  modal(title,`
    <div class="stat">${format(r.score)}</div><b>${result}</b>
    <div class="summary">
      <span>${r.meters}${r.daily?' / 720':''} m</span>
      <span>${chain}</span>
      <span>${r.version===1 ? r.bells+' bells':r.perfects+' perfect'}</span>
    </div>
    ${advice?'<p class="lesson">'+advice+'</p>':''}
    ${daily?giftRow(r):`<div class="track"><span style="width:${next?profile.stars/next[2]*100:100}%"></span></div><div class="goal">${goal}</div>`}
    ${!victory && clue?'<div class="clue">'+clue+'</div>':''}
    ${action('retry',retry,'ruby')}
    ${row(...(r.cozy?[]:[action('share','Copy race link')]),action('home','Home'))}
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
  const url=new URL(location.pathname, location.origin)
  url.searchParams.set('route',run.seed)
  url.searchParams.set('beat',run.score)
  url.searchParams.set('v',run.version)
  const replay=encodeReplay(presses,run.version)
  if(replay) url.searchParams.set('ghost',replay)
  const output=$('shared')
  try {
    await navigator.clipboard.writeText(url.href)
    output.textContent='Race link copied!'
  } catch {
    const input=document.createElement('input')
    input.readOnly=true
    input.value=url.href
    input.setAttribute('aria-label','Challenge link')
    output.replaceChildren('Copy this race link',input)
    input.select()
  }
}

function dismiss() {
  if(state==='pause') resume()
  else setView('home')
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
  audio.start()
  audio.fx('tap')
  switch(cmd) {
    case 'play': case 'daily': case 'cozy': start(cmd); break
    case 'record':
      if(recordRace) {
        profile.hideGhost=false
        start(recordRace.mode,recordRace.seed,false,recordRace.version)
      }
      break
    case 'retry': start(run.mode,run.seed,challengeRun,run.version); break
    case 'accept': start(challenge.mode,challenge.seed,true,courseVersion); break
    case 'share': share(); break
    case 'close': dismiss(); break
    case 'help': help(); break
    case 'motion': profile.motion=!profile.motion;save();help();break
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
      button.textContent=run.hideGhost?'Show ghost':'Hide ghost'
      save()
      break
    case 'resume': resume(); break
    case 'home': save(); setView('home'); break
  }
})
panel.oncancel=e=>{ e.preventDefault(); dismiss() }
function leap() {
  resumeTime=0
  audio.start()
  if(presses.length<=1198) presses.push(tick)
  run.press()
}
document.addEventListener('pointerdown',e=>{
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
  if(panel.open && state!=='end') return
  if(e.code!=='Space' && e.code!=='ArrowUp' && e.code!=='KeyW') return
  if(e.target.closest('button') && state!=='running' && e.target!==panel.querySelector('.ruby')) return
  e.preventDefault()
  if(state==='running') leap()
  else if(state==='home'){audio.start();start('play')}
  else if(state==='end' && performance.now()-endTime>360) start(run.mode,run.seed,challengeRun,run.version)
})
window.addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden) pause()})
window.addEventListener('pagehide',save)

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
      const rescue=run.saveWindow && !profile.motion && !motion.matches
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
  render(run,dye(),time,frameTime,motion.matches||profile.motion)
  requestAnimationFrame(frame)
}
icons()
soundControls()
if(profile.muted) audio.mute(true)
setView('home')
if(challenge) {
  modal('A challenge!',`<p>${challenge.mode==='daily'?'Daily Run':'Rooftop Run'} · ${challenge.seed}</p>
    <p>Beat <b>${format(challenge.score)}</b> points on the same route.</p>
    ${ghostFor(challenge.seed,challenge.mode,query.get('ghost'))?'<p>Race the ghost of your friend’s run.</p>':''}
    <p>${courseVersion===1?'Original course • ':''}Jump, then dash in the air. Bells refill your dash.</p>
    ${action('accept','Take the challenge','ruby')}`)
  history.replaceState(null,'',location.pathname)
}
requestAnimationFrame(frame)
