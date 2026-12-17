// "The Steeple Chase" · D major, 6/8. Each row covers four bars.
// A chord gives the bass and three upper voices. The melody uses scale
// degrees from D4 (1) to A5 (c), with dashes tying the preceding note.
const D = [38, 57, 62, 66], AoverCsharp = [37, 57, 61, 64], Bm = [35, 54, 59, 62]
const G = [43, 55, 59, 62], DoverFsharp = [42, 57, 62, 66], FsharpMinor = [42, 57, 61, 66]
const Em = [40, 55, 59, 64], A = [45, 57, 61, 64], A7 = [45, 55, 61, 64]
const Gm = [43, 55, 58, 62], DoverA = [45, 57, 62, 66]
const scale = [0, 62, 64, 66, 67, 69, 71, 73, 74, 76, 78, 79, 81]
const tune = [
  [D, '3-558-'], [AoverCsharp, '7-595-'], [Bm, '6-38-6'], [FsharpMinor, '5--3--'],
  [G, '4-668-'], [DoverFsharp, '5-38-5'], [Em, '4324-6'], [A7, '5--2-1'],
  [D, '3-558-'], [A, '7-595-'], [Bm, '6-8a-9'], [FsharpMinor, 'a--5--'],
  [G, 'b-a8-6'], [DoverFsharp, 'a-98-5'], [Em, '6-432-'], [A7, '5---45'],

  [D, '8--a-9'], [AoverCsharp, '7-55-7'], [Bm, '8--a-8'], [FsharpMinor, '9--5-3'],
  [G, '6-88-b'], [D, 'a-58-5'], [Em, '6-4543'], [A, '2---35'],
  [D, '8--a-9'], [A, '7-59-c'], [Bm, 'a-98-6'], [FsharpMinor, '5--3-5'],
  [G, '468b-a'], [DoverA, '9-88-5'], [A7, '7-697-'], [D, '8-----'],

  [Bm, '6--8--'], [FsharpMinor, '5--3-5'], [G, '4--6-8'], [D, '3-----'],
  [Em, '2-46--'], [Bm, '3-58--'], [G, 'b--a-8'], [A, '9-----'],
  [Bm, 'a--8--'], [FsharpMinor, '9--7-5'], [G, '8--6-4'], [DoverFsharp, '5--3--'],
  [Em, '4-32-4'], [DoverA, '3-21-3'], [A7, '2-45-7'], [A, '9---75'],

  [D, '3-558-'], [AoverCsharp, '7-595-'], [Bm, '6-38-6'], [FsharpMinor, '5--3-5'],
  [G, '4-668-'], [DoverFsharp, '5-38-a'], [Em, 'b-a986'], [A7, '9--7-5'],
  [D, 'a--8-a'], [A, 'c-97-5'], [Bm, 'a-98-6'], [DoverFsharp, '5--3--'],
  [G, '4-68-b'], [Gm, 'b--8--'], [A7, '9-5797'], [D, '8---53'],
]

const hz = note => 440 * 2 ** ((note - 69) / 12)
const running = () => mode === 'play' || mode === 'daily'
let ctx, master, music, effects, noise, waves, timer
let mode = 'menu', muted = false, step = 0, nextTime = 0, chord = D
let lastStar = -1
let district = 0, rushing = false

// Read these on the next eighth note. A change of scenery keeps the current
// melody and beat intact, even when the camera crosses a district mid-bar.
function mood(place, rush) {
  district = place % 3
  rushing = Boolean(rush)
}

function gain(output, volume) {
  const node = ctx.createGain()
  node.gain.value = volume
  node.connect(output)
  return node
}

function setup(Context) {
  ctx = new Context()
  const compressor = ctx.createDynamicsCompressor()
  compressor.threshold.value = -15
  compressor.knee.value = 9
  compressor.ratio.value = 5
  compressor.connect(ctx.destination)
  master = gain(compressor, 0)
  music = gain(master, 0.56)
  effects = gain(master, 0.85)

  // Short, dark stereo reflections keep the music-box attacks clear.
  for (const side of [-1, 1]) {
    const echo = ctx.createDelay()
    echo.delayTime.value = side < 0 ? 0.161 : 0.237
    const filter = ctx.createBiquadFilter()
    filter.frequency.value = 2700
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain()
    if (pan.pan) pan.pan.value = side * 0.68
    music.connect(echo)
    effects.connect(gain(echo, 0.45))
    echo.connect(filter).connect(pan).connect(gain(master, 0.17))
    filter.connect(gain(echo, 0.22))
  }
  function wave(...partials) {
    return ctx.createPeriodicWave(new Float32Array(partials.length + 1),
      Float32Array.from([0, ...partials]))
  }
  waves = {
    felt: wave(1, 0.4, 0.12, 0.05),
    pipe: wave(1, 0.055, 0.31, 0.02, 0.07),
    pluck: wave(1, 0.52, 0.24, 0.11, 0.06, 0.03),
    glass: wave(1, 0.23, 0.035, 0.13, 0.02, 0.006),
  }
  noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.45), ctx.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
}

function envelope(bus, time, peak, attack, length) {
  const out = gain(bus, 0)
  out.gain.setValueAtTime(0, time)
  out.gain.linearRampToValueAtTime(peak, time + attack)
  out.gain.exponentialRampToValueAtTime(peak * 0.001, time + length)
  return out
}

function tone(bus, time, frequency, peak, length, shape = 'sine', attack = 0.004, slide) {
  const voice = ctx.createOscillator()
  if (waves[shape]) voice.setPeriodicWave(waves[shape])
  else voice.type = shape
  voice.frequency.setValueAtTime(frequency, time)
  if (slide) voice.frequency.exponentialRampToValueAtTime(slide, time + length * 0.73)
  voice.connect(envelope(bus, time, peak, attack, length))
  voice.start(time)
  voice.stop(time + length)
}

function brush(bus, time, peak, length, from, to) {
  const source = ctx.createBufferSource()
  source.buffer = noise
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = 1.6
  filter.frequency.setValueAtTime(from, time)
  filter.frequency.exponentialRampToValueAtTime(to, time + length)
  source.connect(filter).connect(envelope(bus, time, peak, length * 0.18, length))
  source.start(time, Math.random() * 0.1, length)
}

// The bell's short, slightly inharmonic strike decays before its ringing body.
function chime(bus, time, note, peak, length) {
  const f = hz(note)
  tone(bus, time, f, peak, length, 'glass')
  tone(bus, time, f * 2.76, peak * 0.21, length * 0.36)
  tone(bus, time, f * 4.09, peak * 0.09, length * 0.2)
}

function beat(time, tick) {
  const bar = Math.floor(step / 6) % tune.length
  const i = step % 6
  const [harmony, line] = tune[bar]
  const [bass, low, mid, high] = harmony
  const playing = running() || mode === 'cozy'
  const forest = playing && district === 1
  const dawn = playing && district === 2
  const rush = playing && rushing
  const light = !running() || forest || (bar >= 32 && bar < 44)
  if (i === 0) {
    chord = harmony
    // Bowed inner voices carry the quieter bridge between the plucks.
    for (const note of [low, mid, high]) {
      tone(music, time, hz(note), light ? 0.052 : 0.032, tick * 10, 'felt', tick * 1.9)
    }
  }
  if (line[i] !== '-') {
    const note = scale[parseInt(line[i], 16)]
    let duration = 1
    while (line[i + duration] === '-') duration++
    const accent = i % 3 === 0 ? 0.22 : 0.16
    const length = 0.45 + tick * duration * 1.5
    if (forest) {
      tone(music, time, hz(note), accent * 0.9, length, 'pipe', 0.033)
      if (i === 0) chime(music, time, note + 12, 0.048, 0.38)
    } else {
      chime(music, time, note, accent, length)
    }
    if (dawn && (duration > 1 || i % 3 === 0)) {
      tone(music, time, hz(note - 12), 0.135, length * 1.35, 'felt', 0.085)
    } else if (running() && bar >= 48 && duration > 1) {
      tone(music, time, hz(note - 12), 0.105, tick * duration * 2, 'pluck')
    }
  }

  if (i === 0 || (i === 3 && !light)) {
    tone(music, time, hz(i ? bass + 12 : bass), i ? 0.19 : 0.29, tick * 5, 'felt', 0.012)
  }
  if (rush) {
    // Trade the off-beats for a rolling harp figure under the pickup sounds.
    const note = [low, mid, high, low + 12, mid + 12, high][i]
    tone(music, time, hz(note), 0.12, tick * 2.8, 'pluck')
    tone(music, time + tick * 0.5, hz(note + 12), 0.044, tick * 1.4, 'felt')
  } else if (light) {
    const note = [low, mid, high, low + 12, high, mid][i]
    tone(music, time, hz(note), 0.096, tick * 4, 'pluck')
  } else if (i === 1 || i === 4 || (i === 5 && bar % 4 === 3)) {
    tone(music, time, hz(mid), 0.11, tick * 1.9, 'pluck')
    tone(music, time + 0.009, hz(i === 1 ? low : high), 0.1, tick * 1.7, 'pluck')
  }
  if ((!light || rush) && i % 3 !== 1) {
    const strength = i % 3 === 0 ? 1 : 0.48
    brush(music, time, strength * 0.078, 0.15, 6900, 4600)
    tone(music, time + 0.014, i ? 3530 : 3170, strength * 0.016, 0.12)
    tone(music, time + 0.019, 5710, strength * 0.012, 0.09)
  }
  step++
}

function schedule() {
  const tick = 20 / (running() ? 112 : mode === 'cozy' ? 89 : 76)
  const now = ctx.currentTime
  if (nextTime < now) nextTime = now + 0.012
  while (nextTime < now + 0.12) {
    beat(nextTime, tick)
    nextTime += tick
  }
}

function sync() {
  if (!ctx) return
  const audible = !muted && !document.hidden
  const now = ctx.currentTime
  master.gain.setTargetAtTime(audible ? 1 : 0, now, 0.01)
  music.gain.setTargetAtTime(mode === 'pause' ? 0 : mode === 'end' ? 0.29 : 0.56, now, 0.07)
  if (!audible || mode === 'pause') {
    clearInterval(timer)
    timer = null
  } else if (!timer) {
    schedule()
    timer = setInterval(schedule, 45)
  }
}

function start() {
  if (muted || typeof window === 'undefined') return
  const Context = window.AudioContext || window.webkitAudioContext
  if (!Context) return
  try {
    if (!ctx) {
      setup(Context)
      document.addEventListener('visibilitychange', sync)
      sync()
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
  } catch {
    // Audio may be denied in a sandboxed frame. Gameplay remains available.
    clearInterval(timer)
    timer = null
    document.removeEventListener('visibilitychange', sync)
    ctx?.close().catch(() => {})
    ctx = null
  }
}

function scene(name) {
  if (mode === name) return
  if (mode === 'end' && ctx) nextTime = Math.min(nextTime, ctx.currentTime + 0.12)
  mode = name
  if (mode === 'end' || mode === 'menu') mood(0, false)
  if (mode === 'end' && ctx) nextTime = ctx.currentTime + 1.35
  sync()
}

function mute(value) {
  if (muted === Boolean(value)) return
  muted = Boolean(value)
  if (!muted) start()
  sync()
}

function fx(name, combo = 0) {
  if (!ctx || muted || document.hidden) return
  const t = ctx.currentTime
  const [, a, b, c] = chord
  const ring = (note, delay, level, length) => chime(effects, t + delay, note, level, length)
  const flourish = (notes, delays, level, length) => notes.forEach((note, i) => {
    ring(note, delays[i], level, length)
  })
  switch (name) {
    case 'tap':
      tone(effects, t, hz(b), 0.16, 0.12, 'pluck', 0.002, hz(c))
      break
    case 'frost':
      tone(effects,t,hz(a-15),.24,1.4,'pipe',.2,hz(a-24))
      flourish([a+12,c,b,a],[0,.18,.36,.54],.22,1.2)
      break
    case 'charm':
      flourish([a,b,c,a+12,c+12,a+24],[.1,.25,.36,.55,.6,.92],.19,1.1)
      break
    case 'dive':
      brush(effects,t,.26,.19,3700,180)
      tone(effects,t,hz(a+12),.16,.16,'triangle',.008,hz(a-12))
      break
    case 'express':
    case 'light':
      tone(effects,t,hz(a-12),.28,.55,'felt')
      flourish([a,b,c,a+12],[0,.055,.12,.18],.24,.8)
      if(name==='express') ring(c+12,.23,.22,1)
      break
    case 'flight':
      brush(effects,t,.18,.64,320,4200)
      flourish([a+12,c+12,b+12,c+12,a+24],[.28,.44,.54,.64,.8],.21,.75)
      break
    case 'flap':
      brush(effects,t,.12,.14,470,2900)
      break
    case 'ring':
      ring([a,b,c][combo-1]+12,0,.24,1)
      ring(a+24,.1,.13,.66)
      break
    case 'sweep':
      flourish([a,b,c,a+12,b+12,c+12],[.03,.1,.18,.26,.33,.39],.19,.83)
      break
    case 'jump':
      tone(effects, t, hz(a), 0.18, 0.26, 'felt', 0.008, hz(c + 12))
      brush(effects, t, 0.095, 0.14, 800, 3000)
      break
    case 'dash':
      brush(effects, t, 0.36, 0.31, 4600, 420)
      tone(effects, t, hz(b + 12), 0.17, 0.22, 'triangle', 0.013, hz(a))
      ring(c + 12, 0.08, 0.09, 0.48)
      break
    case 'perfect':
    case 'bell': {
      const notes = [a, b, c, a + 12, b + 12, c + 12, a + 24]
      const index = Math.min(4, Math.max(0, Math.floor(combo) - 1))
      if (name === 'perfect') {
        tone(effects, t, hz(notes[index] - 12), 0.21, 0.31, 'pluck')
        flourish(notes.slice(index, index + 3), [0, 0.04, 0.08], 0.2, 0.88)
      } else {
        ring(notes[index], 0, 0.27, 1.1)
        ring(notes[index + 2], 0.055, 0.14, 0.85)
      }
      break
    }
    case 'gift': {
      brush(effects, t, 0.16, 0.17, 1100, 4100)
      tone(effects, t, hz(a - 12), 0.24, 0.28, 'felt', 0.008, hz(a))
      flourish([c, a + 12, c + 12], [0.06, 0.115, 0.23], 0.18, 0.82)
      break
    }
    case 'rush':
      // The third bell already supplies the attack. Open up underneath it.
      brush(effects, t + 0.06, 0.15, 0.33, 320, 4200)
      for (const [i, note] of [a - 12, b - 12, c - 12, a].entries()) {
        tone(effects, t + 0.055 * i, hz(note), 0.13, 0.78, 'felt', 0.032)
      }
      break
    case 'star':
      if (t - lastStar < (rushing ? 0.1 : 0.06)) break
      lastStar = t
      ring([a, b, c][step % 3] + 12, 0, rushing ? 0.105 : 0.14, 0.42)
      if (!rushing) ring(a + 24, 0.054, 0.065, 0.29)
      break
    case 'stomp':
      tone(effects, t, 215, 0.34, 0.24, 'felt', 0.002, 62)
      brush(effects, t, 0.21, 0.16, 1700, 280)
      ring(a + 12, 0.072, 0.11, 0.4)
      break
    case 'hurt':
      tone(effects, t, 360, 0.26, 0.47, 'pluck', 0.006, 77)
      tone(effects, t + 0.04, 290, 0.17, 0.38, 'triangle', 0.005, 65)
      brush(effects, t, 0.22, 0.28, 900, 200)
      break
    case 'milestone':
      flourish([a, b, c, a + 12], [0, 0.09, 0.18, 0.27], 0.17, 0.8)
      break
    case 'loss':
      tone(effects, t, hz(59), 0.18, 0.42, 'pipe', 0.018)
      tone(effects, t + 0.11, hz(57), 0.17, 0.55, 'pipe', 0.018)
      tone(effects, t + 0.25, hz(50), 0.22, 0.8, 'felt', 0.025)
      ring(62, 0.27, 0.14, 0.88)
      break
    case 'finish':
      flourish([57, 62, 66, 69, 74], [0, 0.13, 0.21, 0.29, 0.5], 0.21, 1.4)
      tone(effects, t + 0.5, hz(50), 0.25, 1.6, 'felt')
      break
    case 'unlock':
      flourish([a, c, b + 12, a + 12, c + 12, a + 24], [0, 0.1, 0.2, 0.3, 0.4, 0.5], 0.18, 1.1)
      break
  }
}

export const audio = { start, scene, mood, mute, fx }
