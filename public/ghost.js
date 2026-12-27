import { Run } from './run.js'

// Record gaps between presses in fixed simulation ticks. Each URL
// character carries five low bits and a continuation bit. Zero gaps are valid.
const CURRENT = 2
const DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const MAX_LENGTH = 1200
const MAX_TICK = 2 ** 30 - 1
const MAX_COMPACT_COUNT = 4095

function encodeCompact(pressTicks, version) {
  const count = pressTicks.length
  if (count > MAX_COMPACT_COUNT) return ''
  let out = version + '_.' + DIGITS[count >> 6] + DIGITS[count & 63]
  let acc = 0, bits = 0, previous = 0
  const emit = (val, width) => {
    for (let i = width - 1; i >= 0; i--) {
      acc = (acc << 1) | ((val >>> i) & 1)
      bits++
      if (bits === 6) {
        out += DIGITS[acc]
        acc = bits = 0
        if (out.length > MAX_LENGTH) return false
      }
    }
    return true
  }
  for (const input of pressTicks) {
    const dive = Boolean(input?.dive)
    const tick = dive ? input.tick : input
    if (!Number.isInteger(tick) || tick < previous || tick > MAX_TICK) return ''
    const gap = tick - previous
    let ok
    if (!dive) {
      if (gap < 32) ok = emit(0, 2) && emit(gap, 5)
      else if (gap < 160) ok = emit(1, 2) && emit(gap - 32, 7)
      else if (gap < 672) ok = emit(2, 2) && emit(gap - 160, 9)
      else ok = emit(0b11110, 5) && emit(gap, 30)
    } else {
      if (gap < 64) ok = emit(0b110, 3) && emit(gap, 6)
      else if (gap < 576) ok = emit(0b1110, 4) && emit(gap - 64, 9)
      else ok = emit(0b11111, 5) && emit(gap, 30)
    }
    if (!ok) return ''
    previous = tick
  }
  if (bits > 0) {
    out += DIGITS[acc << (6 - bits)]
    if (out.length > MAX_LENGTH) return ''
  }
  return out
}

function decodeCompact(token) {
  if (token.length < 5) return null
  const hi = DIGITS.indexOf(token[3])
  const lo = DIGITS.indexOf(token[4])
  if (hi < 0 || lo < 0) return null
  const count = (hi << 6) | lo
  const totalBits = (token.length - 5) * 6
  const vals = new Uint8Array(token.length - 5)
  for (let i = 5; i < token.length; i++) {
    const d = DIGITS.indexOf(token[i])
    if (d < 0) return null
    vals[i - 5] = d
  }
  let pos = 0
  const read = (width) => {
    if (pos + width > totalBits) return -1
    let v = 0
    for (let i = 0; i < width; i++) {
      const byte = vals[Math.floor(pos / 6)]
      const bit = (byte >>> (5 - (pos % 6))) & 1
      v = (v * 2) + bit
      pos++
    }
    return v
  }
  const presses = []
  let tick = 0
  for (let i = 0; i < count; i++) {
    const tag = read(2)
    if (tag < 0) return null
    let gap = 0, dive = false
    if (tag === 0) {
      gap = read(5)
    } else if (tag === 1) {
      const v = read(7)
      gap = v < 0 ? -1 : v + 32
    } else if (tag === 2) {
      const v = read(9)
      gap = v < 0 ? -1 : v + 160
    } else {
      const b2 = read(1)
      if (b2 < 0) return null
      if (b2 === 0) {
        dive = true
        gap = read(6)
      } else {
        const b3 = read(1)
        if (b3 < 0) return null
        if (b3 === 0) {
          dive = true
          const v = read(9)
          gap = v < 0 ? -1 : v + 64
        } else {
          const b4 = read(1)
          if (b4 < 0) return null
          dive = b4 === 1
          gap = read(30)
        }
      }
    }
    if (gap < 0) return null
    tick += gap
    if (tick > MAX_TICK) return null
    presses.push({ tick, dive })
  }
  // Reject leftover extra characters or non-zero padding bits.
  const remaining = totalBits - pos
  if (remaining >= 6) return null
  if (remaining > 0 && read(remaining) !== 0) return null
  return presses
}

export function encodeReplay(pressTicks, version = CURRENT) {
  let token = version+'_'
  let previous = 0
  let overflow = false
  for (const input of pressTicks) {
    const tick=version>=3 && input?.dive ? input.tick : input
    if (!Number.isInteger(tick) || tick < previous || tick > MAX_TICK) return ''
    if (!overflow) {
      let gap = tick - previous
      // The low bit in night runs distinguishes dive from jump.
      if(version>=3) gap=gap*2+Number(!!input?.dive)
      while (gap >= 32) {
        token += DIGITS[32 + (gap & 31)]
        gap >>>= 5
      }
      token += DIGITS[gap]
      if (token.length > MAX_LENGTH) {
        if (version < 3) return ''
        overflow = true
      }
    }
    previous = tick
  }
  if (overflow) return encodeCompact(pressTicks, version)
  return token
}

function decodeReplay(token) {
  if (typeof token !== 'string' || token.length > MAX_LENGTH || !/^[1234]_/.test(token)) return null
  const night=Number(token[0])>=3
  if (night && token[2] === '.') return decodeCompact(token)
  const presses = []
  let tick = 0, shift = 0, gap = 0
  for (let i = 2; i < token.length; i++) {
    const digit = DIGITS.indexOf(token[i])
    // Reject invalid characters, non-minimal encodings and overlong gaps.
    if (digit < 0 || (shift && digit === 0) || shift >= 30) return null
    gap += (digit & 31) << shift
    if (digit >= 32) {
      shift += 5
    } else {
      tick+=night ? gap>>>1 : gap
      if(tick>MAX_TICK) return null
      presses.push({tick,dive:night && !!(gap&1)})
      shift = gap = 0
    }
  }
  return shift ? null : presses
}

export function validReplay(token, version) {
  return typeof token==='string' && token.startsWith(version+'_') && !!decodeReplay(token)
}

export function ghostFor(seed, mode, token) {
  const presses = decodeReplay(token)
  if (!presses) return null
  const run = new Run(seed, mode, undefined, Number(token[0]))
  let tick = 0, next = 0
  return {
    run,
    step() {
      while (presses[next]?.tick === tick) {
        if(presses[next].dive) run.down()
        else run.press()
        next++
      }
      run.step()
      tick++
    }
  }
}
