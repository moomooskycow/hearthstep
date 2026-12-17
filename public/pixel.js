const ink = '#100f29'
const colors = {
  X: ink, U: '#422143', R: '#e91b3c', r: '#9f1336', P: '#ff6974',
  I: '#dbedff', W: '#fffce1', S: '#8296df', B: '#203464', N: '#171936',
  A: '#fff88e', G: '#ffc02b', g: '#ed771e', b: '#a64421',
  T: '#32f4cd', t: '#00a394', C: '#4ba8ff', D: '#3d58a0'
}
const sprites = {
  gift: [
    '...XXX...XXX...',
    '..XAGGX.XGAGX..',
    '..XGXGGXGGXGX..',
    '...XGGAAGGGX...',
    'XXXXXXXXXXXXXXX',
    'XPPRRRAAGRRRRPX',
    'XRRRRRAGGRRRRRX',
    'XrrrrrGggrrrrrX',
    '.XPRRRAGGRRRrX.',
    '.XRRRRAGGRRRrX.',
    '.XRRRRAGGRRRrX.',
    '.XRRRRAGGRRRrX.',
    '.XrrrrGggrrrrX.',
    '.XXXXXXXXXXXXX.'
  ],
  star: [
    '......X......',
    '.....XAX.....',
    '.....XAGX....',
    '....XAWGX....',
    'XXXXAAWGGXXXX',
    'XAAAAAGGGGGgX',
    '.XGAGGGGGGgX.',
    '..XGAGGGggX..',
    '...XGGGGgX...',
    '..XGGGGGggX..',
    '..XGGgggggX..',
    '..XggXXbgbX..',
    '.XgbX..XXbX..',
    '.XXX.....XX..'
  ],
  heart: [
    '..XXXX...XXXX..',
    '.XPPPXX.XXPPPX.',
    'XPWWPRRXRRPPRrX',
    'XPWPRRRRRRRRRrX',
    'XPRRRRRRRRRRrrX',
    'XRRRRRRRRRRrrrX',
    '.XRRRRRRRRrrrX.',
    '..XRRRRRRrrrX..',
    '...XRRRRrrrX...',
    '....XRRrrrX....',
    '.....XrrrX.....',
    '......XrX......',
    '.......X.......'
  ],
  bell: [
    '......XXXX......',
    '.....XGAgGX.....',
    '..XX.XGXbgX.XX..',
    '.XPPXXrrrrXXPPX.',
    '.XRRrPRRRRPrrRX.',
    '.XrrXrXXXXrXrrX.',
    '..XXGAWAGGgbXX..',
    '...XGWAAGGgbX...',
    '...XAWAGGGgbX...',
    '...XAAGGGGgbX...',
    '..XGAAGGGGGgbX..',
    '..XGGGGGGGGgbX..',
    '.XggggggggggbbX.',
    'XAAWWAAAAAGGGGgX',
    'XGGGGGGGGGGgggbX',
    '.XXXXXGAgbXXXXX.',
    '......XgbX......',
    '.......XX.......'
  ],
  coal: [
    '.......XXX.........',
    '....X..XgX...XX....',
    '...XgXXgGPXXXgX....',
    '...XgGGRRRGGGgX....',
    '.XXrXXXXXXXXXrXXX..',
    '.XrXSSDDDBBBBXrgX..',
    '..XSDDBBBBBBNUXX...',
    '.XDBBBNBBBNNNUUXX..',
    '.XDBBNNNNNNNNUUUX..',
    '.XBBNNNNNNNNNNUUX..',
    '.XNRRNNNNNNNRRNXX..',
    '.XNAAGNNNNNGAAUNX..',
    '.XNNAAGNNNGAANUUX..',
    '..XNNNNNNNNNNUUX...',
    '..XUNNUNUNUNUUrX...',
    '...XUUNNNNUUUrX....',
    '..XBBXXXXXXXBBX....',
    '..XXX.......XXX....'
  ],
  cup: [
    '...AAAAAAAAA...',
    '...AWGGGGGgG...',
    'GGGAWGGGGGgGGGG',
    'G..AWGGGGGgG..G',
    'G..AWGGGGGgG..G',
    '.G.GAGGGGggG.G.',
    '..GGAGGGGggGG..',
    '....GGGGggg....',
    '.....ggggg.....',
    '......GAg......',
    '......GAg......',
    '.....AGGGg.....',
    '...AAAAAAGgg...',
    '...Ggggggggg...'
  ],
  sound: [
    '........W...W..',
    '.......WW....W.',
    '......WWW.W...W',
    '.....WWWW..W..W',
    '.WWWWWWWW..W..W',
    '.WWWWWWWW..W..W',
    '.WWWWWWWW..W..W',
    '.WWWWWWWW..W..W',
    '.IIIIWWWW..W..W',
    '.....IWWW..W..W',
    '......IIW.I...I',
    '.......II....I.',
    '........I...I..'
  ],
  mute: [
    '.......W........',
    '......WW........',
    '.....WWW........',
    '....WWWW.II...II',
    'WWWWWWWW..II.II.',
    'WWWWWWWW...III..',
    'WWWWWWWW....I...',
    'WWWWWWWW...III..',
    'IIIIWWWW..II.II.',
    '....IIWW.II...II',
    '.....IIW........',
    '......II........',
    '.......I........'
  ],
  play: ['WW.........','WWWW.......','WWWWW......','WWWWWWW....','WWWWWWWWW..','WWWWWWWWWWW','WWWWWWWWW..','WWWWWWW....','WWWWW......','WWWW.......','WW.........'],
  pause:['WWWW...WWWW','WWWW...WWWW','WWWW...WWWW','WWWW...WWWW','WWWW...WWWW','WWWW...WWWW','WWWW...WWWW','WWWW...WWWW','WWWW...WWWW','WWWW...WWWW','IIII...IIII'],
  calendar: [
    '...WW....WW...',
    '...II....II...',
    'PPPIIPPPPIIPPP',
    'RRRRRRRRRRRRRR',
    'rrrrrrrrrrrrrr',
    'WWWWWWWWWWWWWW',
    'WWWWWWGGWWWWWW',
    'WWWWWWGGWWWWWW',
    'WWWWGGGGGGWWWW',
    'WWWWWGGGGWWWWW',
    'WWWWgGWWGgWWWW',
    'WWWWWWWWWWWWWW',
    'IIIIIIIIIIIIII',
    'SSSSSSSSSSSSSS'
  ],
  scarf: [
    '...rrrrrrrrr...',
    '..rRRRRRRRRRr..',
    '.rRRrrrrrrrrRr.',
    '.rRr........rr.',
    '.PRRRrrrrrrRRP.',
    '.RPRRRRRRRRPRR.',
    '..RRPPPPPPRRR..',
    '...rrRRRRRrrR..',
    '....rPPPr.RWW..',
    '....RRRRr.RRR..',
    '...RPPPr..RRR..',
    '...RWWWr..r.r..',
    '..RWWWr........',
    '..RRRr.........',
    '.r.r.r.........'
  ],
  help:['..WWWWW..','.WWWWWWW.','WWW...WWW','WWW...WWW','.....WWW.','....WWW..','...WWW...','...III...','.........','...WWW...','...III...'],
  close:['WW......WW','WWW....WWW','.WWW..WWW.','..WWWWWW..','...WWWW...','...WWWW...','..WWWWWW..','.WWW..WWW.','WWW....WWW','WW......WW'],
  moon:['.....AAAA...','...AAAAA....','..AAAGG.....','.AAAGG......','.AAAGG......','AAAGGG......','AAAGGG......','AAAGGGG....A','.AAGGGGGGGA.','.AAGGGGGGGA.','..AAGGGGGA..','....AGGA....']
}

// Cache painted pixels, so each sprite is one blit per frame.
const tiles = {}
export function tile(name) {
  if (!tiles[name]) {
    const rows = sprites[name]
    const img = document.createElement('canvas')
    img.width = Math.max(...rows.map(r => r.length))
    img.height = rows.length
    const c = img.getContext('2d')
    rows.forEach((row, y) => [...row].forEach((k, x) => {
      if (colors[k]) {
        c.fillStyle = colors[k]
        c.fillRect(x, y, 1, 1)
      }
    }))
    tiles[name] = img
  }
  return tiles[name]
}

export function stamp(c, name, x, y, scale = 1) {
  const img = tile(name)
  const w = Math.round(img.width * scale), h = Math.round(img.height * scale)
  c.drawImage(img, Math.round(x - w / 2), Math.round(y - h / 2), w, h)
}

export function icon(name) {
  const el = tile(name).cloneNode()
  el.getContext('2d').drawImage(tile(name), 0, 0)
  el.setAttribute('aria-hidden', 'true')
  return el
}
