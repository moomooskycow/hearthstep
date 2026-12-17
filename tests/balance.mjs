// Reproducible timing experiments, kept outside the fast test suite.
// Run both course generators against identical seeds and rules for pressing.
import {Run, STEP} from '../public/run.js'

const count = Number(process.argv[2]) || 180
const strategies = [250, 500, 650, 'irregular', 'bells', 'recover', 'gold', 'cues']
const ticks = ms => Math.round(ms / (1000 * STEP))

function simulate(version, strategy, id) {
  let state = id+832
  const rand = () => (state = (Math.imul(1664525,state)+1013904223) >>> 0) / 2**32
  const run = new Run('trial'+id,'daily',undefined,version)
  let next = 0
  for(let t=0; !run.done && t<9500; t++) {
    if(t>=next) {
      const fixed = typeof strategy==='number'
      const irregular = strategy==='irregular'
      const coal = run.items.some(i=>i.type==='coal' && !i.gone && i.x>run.x && i.x-run.x<48)
      const jump = run.floor && (run.floor.end-run.x<28 || coal)
      const bell = run.target
      const lock = bell && (strategy!=='gold' || bell.x-run.x<=71)
      const landing = run.roofs.some(p=>run.x>=p.x && p.end>run.x+12)
      const danger = !run.floor && !landing && run.airStep && !run.dash && run.vy>0 &&
        run.roofs.some(p=>run.y>p.y-32 && p.x>run.x && p.x-run.x<76)
      const save = strategy==='cues' ? run.saveWindow : strategy!=='bells' && danger
      if(fixed || irregular || jump || lock || save) {
        run.press()
        next = t+ticks(fixed ? strategy : irregular ? 160+rand()*530 : 220)
      }
    }
    run.step()
  }
  if(!run.done) throw new Error('simulation overran')
  return run
}

for (const version of [1,2]) {
  const rows=[]
  for(const strategy of strategies) {
    if (version===1 && strategy==='cues') continue
    let wins=0, score=0, distance=0, gifts=0
    for(let i=0; i<count; i++) {
      const run=simulate(version,strategy,i)
      if(run.done==='finish') wins++
      score+=run.score
      distance+=run.meters
      gifts+=run.gifts
    }
    rows.push({version, strategy, wins, percent:Math.round(wins*100/count),
      meanScore:Math.round(score/count), meanMeters:Math.round(distance/count),
      meanGifts:(gifts/count).toFixed(1)})
  }
  console.table(rows)
}
