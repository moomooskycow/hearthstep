// Simulation uses seconds and world pixels. Zero is the first roof's snow line.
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
  constructor(seed, mode, emit = () => {}) {
    this.seed = seed
    this.mode = mode
    this.rand = random(seed)
    this.emit = emit
    this.x = this.y = this.vy = this.t = this.lead = this.leg = 0
    this.coyote = this.buffer = this.shield = this.rush = 0
    this.hearts = 3
    this.stars = this.bells = this.chain = this.maxChain = this.bonus = 0
    this.floor = { x: -300, end: 240, y: 0, id: 0 }
    this.roofs = [this.floor]
    this.items = [45, 68, 91].map(x => ({ type: 'star', x, y: -17 }))
    this.airStep = true
    this.generate()
  }

  get score() { return this.bonus + this.meters }
  get meters() { return Math.floor(this.x / 10) }
  get cozy() { return this.mode === 'cozy' }
  get daily() { return this.mode === 'daily' }
  get speed() { return this.cozy ? 103 : 119 + 58 * (1 - Math.exp(-this.x / 5500)) }

  generate() {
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
    if (this.floor || this.dash || !this.airStep) return null
    return this.items.find(i => i.type === 'bell' && !i.gone &&
      i.x > this.x && i.x - this.x < 116 && Math.abs(i.y - this.y + 17) < 77) ?? null
  }

  press() {
    if (this.done) return
    if (this.floor || this.coyote > 0) {
      this.floor = null
      this.coyote = 0
      this.vy = -255
      this.emit('jump', this.x, this.y)
    } else if (this.airStep && !this.dash) {
      const bell = this.target
      const dx = bell ? bell.x - this.x : 65
      const dy = bell ? bell.y + 14 - this.y : -24
      const duration = Math.max(.085, dx / 510)
      this.dash = { dx: dx / duration, dy: dy / duration, left: duration }
      this.airStep = false
      this.emit('dash', this.x, this.y - 15)
    } else this.buffer = .105
  }

  bounce() {
    this.floor = null
    this.coyote = 0
    this.vy = -184
    this.airStep = true
    this.dash = null
  }

  hurt(fell) {
    this.chain = 0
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
    const dx = this.x - i.x, dy = this.y - 14 - i.y
    if (i.type === 'coal') {
      if (Math.abs(dx) > 17 || this.y < i.y - 9 || this.y > i.y + 25) return
      if (this.dash || this.rush > 0 || (this.vy >= 0 && previous <= i.y + 1)) {
        if (!this.dash) this.bounce()
        this.bonus += 40
        this.emit('stomp', i.x, i.y)
      } else if (this.shield <= 0) this.hurt(false)
    } else if (i.type === 'bell') {
      if (dx ** 2 + dy ** 2 > 22 ** 2) return
      this.bounce()
      this.bells++
      this.chain++
      this.maxChain = Math.max(this.chain, this.maxChain)
      this.bonus += 50 * Math.min(8, this.chain)
      if (this.chain % 3 === 0) this.rush = 3.5
      this.emit('bell', i.x, i.y, this.chain)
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
    const previous = this.y
    this.t += dt
    this.shield = Math.max(0, this.shield - dt)
    this.coyote -= dt
    this.buffer -= dt
    this.rush = Math.max(0, this.rush - dt)
    const speed = this.speed
    if (this.dash) {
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
        this.coyote = .102
      }
      if (!this.floor) {
        this.vy += 570 * dt
        this.y += this.vy * dt
        if (this.vy >= 0) {
          this.floor = this.roofs.find(r => this.x >= r.x - 6 && this.x <= r.end + 4 &&
            previous <= r.y + 1 && this.y >= r.y)
          if (this.floor) {
            this.y = this.floor.y
            this.chain = this.vy = 0
            this.airStep = true
            this.emit('land', this.x, this.y)
          }
        }
      }
    }
    this.lead = Math.max(0, Math.min(102, this.lead * Math.exp(-dt * 3.6)))
    for (const i of this.items) {
      if (i.hover !== undefined) i.y = i.hover - 10 - 10 * Math.cos(this.t * 4 + i.x)
      if (!i.gone && Math.abs(i.x - this.x) < 108) this.collect(i, previous)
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
