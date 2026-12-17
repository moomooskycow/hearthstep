// Each cel is painted at native resolution. Position (0, 37) is between the paws.
const fur = {
  X: '#161532', I: '#352039', U: '#663045', D: '#a5362b',
  O: '#da4823', o: '#fa6b1c', a: '#ff9929', y: '#ffd06a',
  W: '#fffcdf', w: '#ffd99d', c: '#e7a77c', b: '#a66766',
  H: '#ffffff', B: '#becdeb', V: '#807da8', p: '#ff7355',
  R: '#ef2140', r: '#aa1238', s: '#6f1839', h: '#ff6551',
  G: '#f7a929', g: '#bd5422'
}

const cap = [
  '..........XXXXXXXXX',
  '.......XXXhhhhhhRRRXX',
  '.....XXhhRRRRRRRRRRRRX',
  '....XhRRRRRRRRRRRRRRrrX',
  '...XhRRRRRRRRRRRRRrrrrrX',
  '..XhRRRRRRRrrRRRRrrrrrrsX',
  '..XRRRrRRrrRRRRrrrsssssXX',
  '.XRRrrsXrrRrrrsXXXBBBBBBXX',
  '.XrrsXXsXXXBBBHHHHHHHHHHHHX',
  '.XssXXBBHHHHHHHHHHHHHHHHHHX',
  '.XXXBHHHHHHHHHHHWWWWWWWWBBX',
  '...XBHHHHWWWWWWWWBBBBBBBVX',
  '...XVBBBBBBBBBBVVXXXXXXXX',
  '....XXXXXXXXXXX'
]

const pom = [
  '..XXX',
  '.XHHWX',
  'XHHHHWX',
  'XHHHWWX',
  'XBWWWBX',
  '.XBBVX',
  '..XXX'
]

const ear = [
  'XX',
  'XIX',
  'XIIX',
  'XUIIX',
  'XDaUUX',
  'XoaapUX',
  'XoayppUX',
  '.XoaappUX',
  '.XOoaapoo',
  '..XOoaoo'
]

const head = [
  '.....XXDoooooaaaayyXX',
  '....XOooooooaaaaayyaaX',
  '...XOooaaaaaaayyyaaaaX',
  '...XOooaayyyaaaaaayaaX',
  '..XDOooaaaaaaaayaaaaoX',
  '.XooooaaaooooaaaaaoaoX',
  'XXOoaaaoooooooooyywwwXX',
  '.XOoyypppooooooyWWWWWWWX',
  '..XoaWpppwwwwwwWWWWWWWWX',
  '.XowWWWWWWWWWWWWWWWWWXX',
  'XUcwWWWWWWWWWWIWWWWUwX',
  '.XXbcwWWWWWWWWWIIIWwX',
  '...XXbccwwwwwwwwwcXX',
  '.....XXXXXXXXXXXX'
]

const tail = [
  'XXXX',
  'XHHWXXXXXXX',
  'XHHHHHHHHWWXXX',
  'XWHHHHHHWWWyyaXX',
  '.XWWWWWWWWayyyyaXX',
  '.XWWWWWWWwyaaaaaoaXX',
  '.XwWWWWWwaaaaaaooooXX',
  '..XwWWWWWWaaaoooooooX',
  '...XcwWWwaaooooooooOOX',
  '....XcwWwooooooooOOOOUX',
  '.....XXcoooooOOOOODDUX',
  '.......XbOOOOOOODDDUX',
  '........XXDDDDDDUUXX',
  '..........XXXXXXXX'
]

const body = [
  '.....XXXXXXXXXXXXX',
  '...XXyaaaaaaooooooXX',
  '..XyaaaaaooOwwWWWWWWWX',
  '.XaaaoooooOowWWWWWWWWWX',
  '.XaoooooooooowWWWWWWWWX',
  'XoaoooooooooOwWWWWWWWWX',
  'XooooooOOOOOocWWWWWWWwX',
  'XOOOOOODDDDDOcwwWWwwwX',
  '.XODDDUUXXXXXXbccwwwX',
  '..XUXXX.......XXXXX'
]

const collar = [
  '.XXXXXXX',
  'XSSSAAAAAAXXXXXXX',
  'XAMMMMMMMMMMMAAAAX',
  'XSMMMMMMMMMMMMMMMX',
  '.XSSSSSSMMMMSSSSX',
  '..XXXXXXSSSSXXXX',
  '........XXXX'
]

const clasp = [
  '.XXX',
  'XyGGX',
  'XWHGX',
  'XGGgX',
  '.XXX'
]

// Each paw follows its own path through contact, push, suspension and recovery.
// Coordinates are relative to the shoulder, in whole pixels.
const stride = [
  [[-8,3],[-5,3],[0,4],[4,5],[5,7],[2,8],[-3,8],[-7,6]],
  [[8,4],[5,7],[1,8],[-3,8],[-6,6],[-4,4],[0,3],[5,3]]
]
const poses = {
  idle: [[1,7],[1,7],[-1,8],[0,8]],
  jump: [[-6,7],[5,3],[-8,5],[6,1]],
  fall: [[-4,6],[4,7],[-1,7],[1,6]],
  dash: [[-7,3],[7,2],[-9,2],[9,1]],
  hurt: [[-4,4],[0,3],[-1,5],[4,4]]
}

function tint(hex, target, a) {
  return '#' + [1,3,5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16)
    return Math.round(c + (target - c) * a).toString(16).padStart(2, '0')
  }).join('')
}

export function drawFox(ctx, x, y, time, pose = 'idle', scarf = '#f23d43') {
  const running = pose === 'run'
  const idle = pose === 'idle'
  const dash = pose === 'dash'
  const t = time * (running ? 20 : 3)
  const step = Math.floor(time * 21) % 8
  const lift = running ? [-2,-1,0,0,0,0,0,-1][step] : 0
  const lean = dash ? 3 : running || pose === 'fall' ? 1 : 0
  const nod = lift + (idle ? Math.round(Math.sin(t) * .72) : dash ? 3 : pose === 'jump' ? -1 : 0)
  const paint = {...fur, M: scarf, S: tint(scarf, 0, .45), A: tint(scarf, 255, .38)}

  ctx.save()
  ctx.translate(Math.round(x), Math.round(y) - 37)
  function box(x, y, w, h, color) {
    ctx.fillStyle = paint[color]
    ctx.fillRect(x, y, w, h)
  }
  function draw(cel, x, y, wave) {
    cel.forEach((row, i) => {
      for (let j = 0; j < row.length;) {
        const c = row[j]
        let end = j + 1
        while (row[end] === c && (!wave || wave[end] === wave[j])) end++
        if (c !== '.') box(x+j, y+i+(wave ? wave[j] : 0), end-j, 1, c)
        j = end
      }
    })
  }

  function leg(index, x, phase) {
    const front = index % 2
    const near = index > 1
    const [dx,dy] = running ? stride[front][(step+phase)%8] : poses[pose][index]
    const base = 27 + lift + (dash ? 1 : 0)
    const foot = base + dy
    const bend = idle ? 0 : front ? -1 : 1
    const length = Math.max(Math.abs(dx),dy)
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i <= length; i++) {
        const a = i / length
        const k = Math.round(dx*a + bend*Math.sin(a*Math.PI))
        const h = Math.round(a*dy)
        const color = near ? a < .4 ? 'o' : a < .65 ? 'O' : 'I' : a < .6 ? 'U' : 'I'
        if (pass || !near || a > .42) box(x+k-2+pass,base+h-2+pass,5-2*pass, 4-2*pass, pass ? color : 'X')
      }
    }
    box(x+dx-2,foot-1,6,3,'X')
    if (near) box(x+dx-1,foot-1,4,2,'I')
    box(x+dx+1,foot-1,2,1,near ? 'U' : 'I')
  }

  const sway = Array.from({length: 23}, (_,i) =>
    Math.round((1-i/22) * (Math.sin(t-i*.04)*1.6 + (dash ? 2 : pose === 'jump' ? 3 : 0))))
  draw(tail, -30, 20+lift, sway)
  leg(0,-4,1)
  leg(1,8,1)
  draw(body, -12, 23+lift)
  leg(2,-9,0)
  leg(3,3,0)

  // Wind travels toward the tip, with an anchored knot and a striped hem.
  for (let i = 0; i < 27; i++) {
    const wave = Math.sin(time*(idle ? 5 : 13)-i*.26)
    const height = Math.round(Math.sin(i/12)*-4 + i/26 * (wave*(dash ? 1 : 1.7) - (idle ? 5 : 7)))
    const yy = 20+nod+height
    const stripe = i === 19 || i === 22 || i === 23
    box(-5-i,yy,1,6,'X')
    if (i < 26) {
      box(-5-i,yy+1,1,1,stripe ? 'W' : 'A')
      box(-5-i,yy+2,1,2,stripe ? 'W' : 'M')
      box(-5-i,yy+4,1,1,stripe ? 'c' : 'S')
    }
  }

  ctx.translate(lean,nod)
  draw(collar,-7,21)
  draw(clasp,6,25)
  draw(['.......XX','.....XXIX','....XUIIX','...XDoaOX','..XDoaaOX','.XDoaaaOX','XDoaaaooX','XDoaaooX'],7,3)
  draw(head,-6,10)
  draw(cap,-12,0)
  draw(pom,-14,8+Math.round(Math.sin(t)*1.2))
  draw(ear,-5,3+(idle && time % 4.1 < .13 ? 1 : 0))
  const blink = (idle && time % 3.6 > 3.45) || pose === 'hurt'
  if (blink) {
    draw(['.XXX','X...'],3,16)
    draw(['XX'],12,16)
  } else {
    draw(['.XX.','XHHX','XHXX','XIIX','.XX.'],3,14)
    draw(['XX','HX','XX','IX'],12,14)
  }
  draw(['.XXX','XVXXX','.XXX'],14,17)
  ctx.restore()
}
