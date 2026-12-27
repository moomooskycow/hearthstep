import { composeNight, descend, chimney, specialMove, updateNight } from './delivery.js'
import { compose } from './course.js'

// Simulation uses seconds and world pixels. Zero is the first roof's snow line.
export const FIRST_ROOF = Object.freeze({ x: -300, end: 240, y: 0, id: 0 })
export const STEP = 1 / 120
export const LEG = 2400
export const FINISH = LEG * 3
export const districts = ['Belltown', 'Evergreen Wood', 'Dawnspire']
export const scarves = [
  ['Cranberry', '#f23d43', 0], ['Peppermint', '#25e3ac', 25],
  ['Plum pudding', '#b879ff', 100], ['Marigold', '#ffb521', 240],
  ['Frostbite', '#38ccff', 500], ['Sugarplum', '#ff75bd', 1000]
]

function random(seed) {
  let h = 1779033703
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 3432918353)
  return () => {
    h = h + 0x6D2B79F5 | 0
    let t = Math.imul(h ^ h >>> 15, 1 | h)
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t)
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}

export class Run {
  constructor(seed, mode, emit = () => {}, version = 2) {
    this.version = version
    this.practice = mode==='practice'
    this.night = version===3 || (version>=4 && mode!=='daily')
    this.strict = version>=4 && mode!=='cozy'
    this.falling = false
    this.wideCount = 0
    this.delivered = this.streak = this.longest = this.express = 0
    this.charge = this.diveStomps = this.charms = this.encounters = 0
    this.wyrm = null
    this.flights = this.rings = this.cleanFlights = this.stomps = 0
    this.dive = this.flight = null
    this.plunging = false
    this.verse = this.gifts = this.perfects = this.rushes = 0
    this.prizes = []
    this.lastAction = -Infinity
    this.lastHurt = null
    this.nextMiss = null
    this.seed = seed
    this.mode = mode
    this.rand = random(seed)
    this.emit = emit
    this.x = this.y = this.vy = this.t = this.lead = this.leg = 0
    this.coyote = this.buffer = this.shield = this.rush = 0
    this.hearts = 3
    this.stars = this.bells = this.chain = this.maxChain = this.bonus = 0
    this.floor = FIRST_ROOF
    this.roofs = [this.floor]
    this.items = version===1 ? [45, 68, 91].map(x => ({type:'star',x,y:-17}))
      : [{type:'star',x:61,y:-47}, {type:'star',x:88,y:-65}, {type:'star',x:116,y:-48}]
    this.airStep = true
    this.generate()
  }

  get score() { return this.bonus + this.meters }
  get meters() { return Math.floor(this.x / 10) }
  get cozy() { return this.mode === 'cozy' }
  get daily() { return this.mode === 'daily' }
  get speed() {
    if(this.cozy) return 103
    if(this.practice) return 146
    const extra=this.strict && this.night ? Math.min(24,Math.floor(this.leg/3)*8) : 0
    return 119+extra+58*(1-Math.exp(-this.x/5500))
  }
  get crossing() {
    if(!this.strict || this.falling || this.dive || this.flight) return null
    return this.roofs.find(p=>p.wide && this.x>=p.edge-150 && this.x<p.x-4)
  }

  get airBonus() { return this.night && this.chain>=5 ? 3500+2000*(this.chain-5) : 0 }
  get cost() { return this.cozy ? 3 : Math.min(5,3+this.flights) }
  get chimney() { return this.night ? chimney(this) : null }
  down() { if(this.night && !this.falling && !this.practice) descend(this) }

  get saveWindow() {
    if(this.flight || this.dive || this.falling) return false
    if (this.version===1 || this.floor || this.dash || !this.airStep || this.vy<0) return false
    const next=this.roofs.find(p=>p.end>this.x+10)
    if(!next || this.x>=next.x-5 || next.x-this.x>=80 ||
      this.y<=next.y-48 || this.y>=next.y+36) return false
    // A rising roof can look dangerous while the jump still clears it.
    // Don't steer a safe landing into a bell over a low gift.
    const flight=Math.max(0,(next.x-this.x-6)/this.speed)
    return this.y + this.vy*flight + 285*flight*flight > next.y
  }

  get gold() {
    const bell = this.target
    return !!bell && this.version>1 && bell.x-this.x <= 76 && bell.x-this.x >= 48
  }

  generate() {
    if(this.night) return composeNight(this)
    if(this.version>1) return compose(this)
    // The original course remains available through pre-update challenge links.
    const pick = n => Math.floor(this.rand() * n)
    const put = (type, x, y) => this.items.push({type, x, y})
    let last = this.roofs.at(-1)
    while (last.end < this.x + 1500) {
      const id = last.id + 1
      const difficulty = this.cozy ? 0 : Math.min(1.27, last.end / 7000)
      const gap = id === 1 ? 42 : 38 + pick(19) + Math.round(difficulty * 32)
      const x = last.end + gap
      const y = id === 1 ? 0 : Math.min(20, Math.max(-28, last.y + (pick(5) - 2) * 9))
      const width = Math.round(151 - difficulty * 58) + pick(71)
      const roof = { x, end: x + width, y, id, district: Math.floor(x / LEG) % 3 }
      this.roofs.push(roof)

      // A low arc over each gap and a higher optional line that links bells.
      const mid = Math.round(x - gap / 2)
      const top = Math.min(y, last.y)
      put('star', last.end - 23, last.y - 30)
      put('star', mid - 19, top - 56)
      put('star', mid + 19, top - 56)
      put('star', x + 23, y - 30)
      const bells = id === 1 || id % 5 === 0 || pick(4) !== 0
      if (bells) {
        put('bell', mid + 5, top - (id === 1 ? 77 : 78 + pick(21)))
        if (id === 1 || id % 5 === 0 || pick(roof.district === 2 ? 2 : 3) === 0) {
          put('star', x + 27, top - 111)
          put('bell', x + 65, top - 117)
          put('star', x + 101, top - 106)
        }
      }
      if (id > 1 && pick(100) < 30 + difficulty * 42) {
        put('coal', x + Math.floor(width / 2), y - 10)
        if (roof.district === 1) this.items.at(-1).hover = y - 10
      } else {
        for (let i = -1; i <= 1; i++) put('star', x + Math.floor(width / 2) + i * 19, y - 16)
      }
      if (id % 7 === 0) put('heart', x + 45, y - 66)
      last = roof
    }
  }

  // A dashed bell catches the player. The same range drives the target reticle.
  get target() {
    if (this.falling || this.floor || this.dash || this.flight || this.dive || !this.airStep) return null
    return this.items.find(i => i.type === 'bell' && !i.gone &&
      i.x > this.x && i.x - this.x < 116 && Math.abs(i.y - this.y + 17) < 77) ?? null
  }

  press() {
    if (this.done) return
    if(this.dive || this.falling) return
    this.lastAction = this.t
    this.walked=false
    if(this.flight) {
      this.vy=-235
      this.emit('flap',this.x,this.y)
      return
    }
    if (this.floor || this.coyote > 0) {
      this.takeoff = this.floor ? this.floor.end - this.x : 0
      this.dashed = false
      this.floor = null
      this.coyote = 0
      this.vy = -255
      this.emit('jump', this.x, this.y)
    } else if (this.airStep && !this.dash) {
      const bell = this.target
      const dx = bell ? bell.x - this.x : this.version===1 ? 65 : 52
      // A late dash can pull the fox over a lip, early empty dashes
      // trade away the second half of the jump.
      let dy = -24
      if(bell) dy = bell.y + 14 - this.y
      else if(this.strict) dy = -18
      else if(this.version>1) {
        const landing=this.roofs.find(p=>p.end>=this.x+dx)
        dy = Math.max(-46, Math.min(-12, landing.y - this.y - 9))
      }
      const duration = Math.max(.085, dx / 510)
      this.dashed = true
      this.dash = { gold: this.gold && bell, dx: dx / duration, dy: dy / duration, left: duration }
      if(this.wyrm && bell) this.dash.timing=dx>76?'Early':'Late'
      this.airStep = false
      this.emit('dash', this.x, this.y - 15)
    } else if(!this.strict || (this.vy>0 && !this.dash)) this.buffer = .105
  }

  bounce() {
    this.plunging = false
    this.floor = null
    this.coyote = 0
    this.vy = -184
    this.airStep = true
    this.dash = null
  }

  hurt(fell) {
    this.plunging = false
    this.streak = 0
    const landing = this.roofs.find(p=>p.end>=this.x)
    this.lastHurt = {fell, at:this.meters, dash:this.dashed, early:this.takeoff>50,
      short:landing ? Math.ceil((landing.x-this.x)/10) : 0}
    this.chain = 0
    if(this.version>1) this.rush = 0
    if(fell && this.strict) {
      // Hearts absorb hits. A missed roof is irreversible. Freeze horizontal
      // position so falling can't collect a pickup or earn extra metres.
      this.falling=true
      this.lastHurt.walked=this.walked
      this.lastHurt.wide=landing?.wide
      this.shield=this.buffer=this.coyote=0
      this.vy=Math.max(90,Math.min(190,this.vy))
      this.emit('drop',this.x,this.y)
      return
    }
    if (!this.cozy && (fell || this.shield <= 0) && this.rush <= 0) {
      this.hearts--
      this.emit('hurt', this.x, this.y - 14)
      if (!this.hearts) {
        this.done = fell ? 'fall' : 'coal'
        return
      }
    }
    this.shield = 1.05
    if (fell) {
      const safe = this.roofs.find(r => r.end > this.x + 34)
      this.x = Math.max(this.x, safe.x + 12)
      this.y = safe.y - 40
      this.airStep = true
      this.vy = this.lead = 0
      this.dash = this.floor = null
      this.emit('rescue', this.x, this.y)
    }
  }

  collect(i, previous) {
    if(this.version>1 && i.type!=='coal' && this.t-this.lastAction>2.5) return
    const dx = this.x - i.x, dy = this.y - 14 - i.y
    if (i.type === 'gift') {
      if (Math.abs(dx)>23 || Math.abs(dy)>26) return
      this.gifts++
      this.prizes[i.index] = true
      this.bonus += 500
      this.emit('gift',i.x,i.y,this.gifts)
    } else if (i.type === 'coal') {
      if (Math.abs(dx) > 17 || this.y < i.y - 9 || this.y > i.y + 25) return
      if (this.dash || this.rush > 0 || (this.vy >= 0 && previous <= i.y + 1)) {
        if(this.plunging) this.diveStomps++
        if (!this.dash) this.bounce()
        this.stomps++
        this.bonus += 40
        this.emit('stomp', i.x, i.y)
      } else if (this.shield <= 0) this.hurt(false)
    } else if (i.type === 'bell') {
      const radius=this.version===1 || this.dash ? 22 : 16
      if (dx ** 2 + dy ** 2 > radius ** 2) return
      const perfect=this.dash?.gold===i
      if(!perfect && this.wyrm && !this.wyrm.resolved) {
        this.wyrm.miss=this.t
        this.wyrm.reason=this.dash?.timing || 'No dash'
      }
      this.bounce()
      this.bells++
      this.chain++
      this.maxChain = Math.max(this.chain, this.maxChain)
      this.bonus += 50 * Math.min(8, this.chain)
      if(perfect) {
        this.perfects++
        if(this.wyrm && !this.wyrm.resolved) {
          const dragon=this.wyrm
          dragon.hits++
          dragon.origin={x:i.x,y:i.y}
          dragon.flash=this.t
          if(dragon.hits===dragon.need) {
            dragon.resolved=this.t
            if(this.practice) this.done='charmed'
            this.charms++
            this.beforeCharm=this.hearts
            this.hearts=Math.min(3,this.hearts+1)
            this.bonus+=2500
            this.emit('charm',i.x,i.y,this.charms)
          } else this.emit('ward',i.x,i.y,dragon.hits)
        }
        this.bonus+=150
      }
      this.emit(perfect?'perfect':'bell', i.x, i.y, this.chain)
      if (this.chain % 3 === 0) {
        this.rush = this.version===1 ? 3.5 : 2.2
        this.rushes++
        this.emit('rush',i.x,i.y,this.chain)
      }
    } else if (i.type === 'heart') {
      if (Math.hypot(dx, dy) > 23) return
      if (this.hearts < 3) this.hearts++
      else this.bonus += 75
      this.emit('heart', i.x, i.y)
    } else {
      if (dx ** 2 + dy ** 2 > (this.rush > 0 ? 104 : 23) ** 2) return
      this.stars++
      this.bonus += this.rush > 0 ? 20 : 10
      this.emit('star', i.x, i.y, this.stars)
    }
    i.gone = true
  }

  step(dt = STEP) {
    if (this.done) return
    if(this.falling) {
      this.t+=dt
      this.y+=(this.vy+=dt*630)*dt
      if(this.y>=83) this.done='fall'
      return
    }
    const previous = this.y, before = this.x
    this.t += dt
    this.shield = Math.max(0, this.shield - dt)
    this.coyote -= dt
    this.buffer -= dt
    this.rush = Math.max(0, this.rush - dt)
    const speed = this.speed
    if(this.flight || this.dive) specialMove(this,dt)
    else if (this.dash) {
      const d = this.dash
      const slice = Math.min(dt, d.left)
      this.x += d.dx * slice
      this.lead += (d.dx - speed) * slice
      this.y += d.dy * slice
      d.left -= dt
      if (d.left <= 0) {
        this.dash = null
        this.vy = -85
      }
    } else {
      this.x += dt * speed
      if (this.floor && this.x > this.floor.end + 4) {
        this.floor = null
        this.takeoff = 0
        this.dashed = false
        this.walked = true
        this.coyote = .102
      }
      if (!this.floor) {
        this.vy += 570 * dt
        this.y += this.vy * dt
        if (this.vy >= 0) {
          this.floor = this.roofs.find(r => this.x >= r.x - 6 && this.x <= r.end + 4 &&
            previous <= r.y + 1 && this.y >= r.y)
          if (this.floor) {
            this.plunging = false
            this.y = this.floor.y
            this.chain = this.vy = 0
            this.airStep = true
            this.emit('land', this.x, this.y)
          }
        }
      }
    }
    this.lead = Math.max(0, Math.min(102, this.lead * Math.exp(-dt * 3.6)))
    if(this.strict && !this.floor && !this.flight && !this.dive && !this.dash &&
      this.vy>0 && this.coyote<=0) {
      const next=this.roofs.find(p=>p.end+4>=this.x)
      if(next && this.y>next.y+1 && (this.x>=next.x-6 || this.y>next.y+12)) {
        this.hurt(true)
        return
      }
    }
    if(this.night) updateNight(this,this.x-before)
    if(this.done) return
    for (const i of this.items) {
      if(i.roll) {
        i.x=i.roll+32*Math.sin(this.t*3+i.roll)
        i.y=i.base-10-29*Math.abs(Math.sin(this.t*3.5+i.roll))
      }
      if (i.hover !== undefined) i.y = i.hover - 10 - 10 * Math.cos(this.t * 4 + i.x)
      if (!this.dive && !this.flight && (!this.plunging || i.type==='coal') && !i.gone && Math.abs(i.x - this.x) < 108) {
        if(i.type==='gift' && this.x > i.x+23) {
          this.prizes[i.index] = false
          if(!this.banked?.[i.index]) this.nextMiss ??= {low:i.low, at:Math.round(i.x/10), index:i.index}
          i.gone=true
        } else this.collect(i, previous)
      }
      if (this.done) return
    }
    if (this.y > 76) this.hurt(true)
    if (this.done) return
    if (this.buffer > 0 && (this.floor || this.airStep)) {
      this.buffer = 0
      this.press()
    }
    if (this.daily && this.x >= FINISH) {
      this.done = 'finish'
      this.bonus += 500 + this.hearts * 100
    } else if (this.x >= (this.leg + 1) * LEG) {
      this.leg++
      this.emit('milestone', this.x, this.y, this.leg)
    }
    if (this.roofs[0].end < this.x - 1000) {
      this.roofs.shift()
      this.items = this.items.filter(i => i.x > this.x - 1000)
    }
    this.generate()
  }
}
