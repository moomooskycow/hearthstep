import { Run } from './run.js'

// Record gaps between presses in fixed simulation ticks. Each URL
// character carries five low bits and a continuation bit. Zero gaps are valid.
const CURRENT = 2
const DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const MAX_LENGTH = 1200
const MAX_TICK = 2 ** 30 - 1

export function encodeReplay(pressTicks, version = CURRENT) {
  let token = version+'_'
  let previous = 0
  for (const input of pressTicks) {
    const tick=version>=3 && input?.dive ? input.tick : input
    if (!Number.isInteger(tick) || tick < previous || tick > MAX_TICK) return ''
    let gap = tick - previous
    // The low bit in night runs distinguishes dive from jump.
    if(version>=3) gap=gap*2+Number(!!input?.dive)
    while (gap >= 32) {
      token += DIGITS[32 + (gap & 31)]
      gap >>>= 5
    }
    token += DIGITS[gap]
    if (token.length > MAX_LENGTH) return ''
    previous = tick
  }
  return token
}

function decodeReplay(token) {
  if (typeof token !== 'string' || token.length > MAX_LENGTH || !/^[1234]_/.test(token)) return null
  const presses = []
  let tick = 0, shift = 0, gap = 0
  const night=Number(token[0])>=3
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
