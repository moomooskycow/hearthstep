import {encodeReplay, ghostFor} from './ghost.js'
import {Run, STEP, FINISH, districts, scarves} from './run.js'
import {render, burst} from './stage.js'
import {icon} from './pixel.js'
import {drawFox} from './fox.js'
import {audio} from './music.js'

const $ = id => document.getElementById(id)
const panel = $('panel')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const touch = matchMedia('(pointer: coarse)')
const today = () => new Date().toISOString().slice(0,10)
const storageKey = 'hearthstep.v1'
const profile = { stars:0, best:0, muted:false, scarf:0, daily:{}, motion:false }
let persistent = true
try {
  Object.assign(profile, JSON.parse(localStorage.getItem(storageKey)))
} catch { persistent = false }

function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(profile)) }
  catch { persistent = false }
}

const query = new URLSearchParams(location.search)
const challengeSeed = query.get('route') || ''
const challenge = /^[a-z0-9]{6}$|^\d{4}-\d{2}-\d{2}$/i.test(challengeSeed)
  ? { seed:challengeSeed, mode:challengeSeed.includes('-')?'daily':'play',
      score:Math.min(99999999,Math.max(0,Math.floor(Number(query.get('beat')) || 0))) } : null

let state = 'home', run, bank, time = 0, last = performance.now(), accumulated = 0
let bannerUntil = 0, frameTime = 0, flashUntil = 0, endTime = 0, challengeRun = false
let tick = 0, presses = []
let resumeTime = 0, lastLives = -1, panelType = ''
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
  if(type === 'milestone') {
    announce(districts[n%3])
  } else if(type === 'star') {
    profile.stars = bank+n
    const unlock = scarves.find(s => s[2]===profile.stars)
    if (unlock) {
      announce(unlock[0]+' scarf unlocked!')
      audio.fx('unlock')
      save()
    }
  } else if(type==='hurt') {
    flashUntil=run.t+.26
    announce(run.hearts?'−1  heart':'',.9)
  } else if(type==='rescue' && run.cozy) announce('Soft landing',.8)
  else if(type==='heart') announce('Heart collected',.85)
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
  panelType=''
  if (state==='home') {
    run=null
    $('best').textContent=format(profile.best)
  }
  audio.scene(state==='home'?'menu':state==='running'?run.mode:state)
}

function start(mode, seed, fromFriend=false) {
  const code=seed || (mode==='daily' ? today() : Math.floor(Math.random()*36**6).toString(36).padStart(6,'0'))
  bank=profile.stars
  run=new Run(code,mode,feedback)
  tick=0
  presses=[]
  if(fromFriend) run.ghost=ghostFor(code,mode,query.get('ghost'))
  challengeRun=fromFriend
  setView('running')
  last=performance.now()
  accumulated=bannerUntil=flashUntil=resumeTime=0
  lastLives=-1
  $('progress').hidden=!run.daily
  if(run.daily) announce('720 m'+(bestFor(run)?'   ·   Best '+format(bestFor(run)):'   ·   Daily Run'),1.8)
  if(run.cozy) announce('Cozy   ·   Unlimited lives',1.7)
  if(fromFriend) announce('Beat '+format(challenge.score)+' points',2)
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
  const label=touch.matches?'Tap':'Space'
  let hint=''
  if(r.t<3.2 && r.bells===0) {
    hint=r.floor||r.coyote>0 ? label+' to jump' : r.airStep?'Again to dash':''
  } else if (r.bells && r.t<4.6) hint='Bells refill your dash!'
  else if (r.t < 7 && r.t>4) hint='Stomp or dash through coal'
  else if (r.rush>0) hint='Star rush  ×2   '+Math.ceil(r.rush)+'s'
  else if (r.chain>0) hint='Bell chain  ×'+r.chain
  else if (challengeRun) hint='Target   '+format(challenge.score)
  labelText('hint',hint)
  if(r.t>bannerUntil) labelText('banner','')
  $('stage').style.backgroundColor=r.t<flashUntil?'#ff244226':''
}

function modal(type,title,html,close=true) {
  panelType=type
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
  modal('help','How to play',`
    <p>Run across the rooftops on Christmas Eve. Jump the gaps and collect stars for new scarves.</p>
    <p><b>${touch.matches?'Tap':'Click or press Space'}</b> to jump.<br>Do it again in the air to dash.</p>
    <p class="line">${mark('bell')}Bells bounce you and refill your dash. Chain three before landing for a star rush.</p>
    <p class="line">${mark('coal')}Stomp or dash through coal. Miss a jump or run into coal and lose a heart.</p>
    <p class="line">${mark('moon')}Try Cozy for slower runs and endless lives.</p>
    ${motion.matches?'Reduced motion is on':action('motion',(profile.motion?'Reduced':'Full')+' motion')}
    ${action('play','Play','ruby')}`)
}
function wardrobe() {
  const options=scarves.map(([name,color,cost],i)=>{
    const locked=profile.stars<cost
    return `<button data-do="wear" data-index="${i}" aria-pressed="${i===profile.scarf}" ${locked?'disabled':''}>
      <canvas width="15" height="15" data-dye="${color}"></canvas>
      ${locked?cost+' stars':name}</button>`
  })
  modal('wardrobe','Scarves',`
    <canvas id="preview" width="54" height="42"></canvas>
    <p><b>${scarves[profile.scarf][0]}</b>  ·  ${format(profile.stars)} stars</p>
    <div id="colors">${options.join('')}</div>
    <p>${persistent?'Keep collecting stars to unlock colors.':'Progress lasts until you close this page.'}</p>
    ${action('close','Done','ruby')}`)
  drawFox($('preview').getContext('2d'),33,40,.7,'idle',scarves[profile.scarf][1])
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
  modal('pause','Paused',`
    <p>${districts[run.leg%3]}  ·  ${run.meters} m</p>
    <p>${touch.matches?'Tap':'Space'} to jump. Again to dash.<br>Ring a bell to refill your dash.</p>
    ${action('resume','Resume','ruby')}
    ${row(action('retry','Restart'),action('home','Home'))}`,false)
}
function resume() {
  setView('running')
  resumeTime=.85
  $('banner').textContent='Ready…'
  bannerUntil=run.t+.02
}
function bestFor(r) { return r.daily ? profile.daily[r.seed]||0 : profile.best }

function finish() {
  endTime=performance.now()
  const r=run
  const best=bestFor(r)
  const record=r.score>best
  if(!r.cozy && record) {
    if(r.daily) profile.daily[r.seed]=r.score
    else profile.best=r.score
  }
  save()
  setView('end')
  $('hint').textContent=$('banner').textContent=''
  const title=r.done==='finish'?'Dawn reached!':r.daily?'Daily Run':r.cozy?'Cozy Run':'Run complete'
  const target=challengeRun?challenge.score:best
  const result=r.cozy?'Stars saved':challengeRun && r.score>target?'Challenge won!':
    challengeRun && r.score===target?'A tie!':target>=r.score?format(target+1-r.score)+' more to beat '+format(target):
    record && best?'New best!':'First score!'
  const next=scarves.find(s=>s[2]>profile.stars)
  const unlocked=scarves.filter(s=>s[2]>bank && s[2]<=profile.stars).at(-1)
  const goal=unlocked?unlocked[0]+' scarf unlocked!':next?
    (next[2]-profile.stars)+' stars to '+next[0]+' scarf':'All scarves unlocked'
  const advice=r.done==='fall'?'Dash in midair to stretch a jump.':r.done==='coal'?'Stomp or dash through coal.':''
  modal('end',title,`
    <div class="stat">${format(r.score)}</div><b>${result}</b>
    <p>${r.meters}${r.daily?' / 720':''} m   ·   ${r.stars} stars   ·   ${r.maxChain>1?'Best chain ×'+r.maxChain:r.bells+' '+(r.bells===1?'bell':'bells')}</p>
    ${advice?'<p>'+advice+'</p>':''}
    <div class="track"><span style="width:${next?profile.stars/next[2]*100:100}%"></span></div>
    <div>${goal}</div>
    ${action('retry',r.daily?'Retry daily':'Try again','ruby')}
    ${row(...(r.cozy?[]:[action('share','Copy race link')]),action('home','Home'))}
    <div id="shared" role="status"></div>`,false)
  if(record || r.done==='finish') audio.fx('finish')
  if(r.done==='finish' && !motion.matches && !profile.motion) {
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
  const replay=encodeReplay(presses)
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
    case 'retry': start(run.mode,run.seed,challengeRun); break
    case 'accept': start(challenge.mode,challenge.seed,true); break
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
  else if(state==='end' && performance.now()-endTime>360) start(run.mode,run.seed,challengeRun)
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
      accumulated+=dt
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
  render(run,scarves[profile.scarf][1],time,frameTime,motion.matches||profile.motion)
  requestAnimationFrame(frame)
}
icons()
soundControls()
if(profile.muted) audio.mute(true)
setView('home')
if(challenge) {
  modal('challenge','A challenge!',`<p>${challenge.mode==='daily'?'Daily Run':'Rooftop Run'} · ${challenge.seed}</p>
    <p>Beat <b>${format(challenge.score)}</b> points on the same route.</p>
    ${ghostFor(challenge.seed,challenge.mode,query.get('ghost'))?'<p>Race the ghost of your friend’s run.</p>':''}
    <p>Jump, then dash in the air. Bells refill your dash.</p>
    ${action('accept','Take the challenge','ruby')}`)
  history.replaceState(null,'',location.pathname)
}
requestAnimationFrame(frame)
