// A verse spans 80 m. The first roof ends at 24 m, so even the last
// verse has 56 m for its prize before the daily finish. Use a shuffled
// set of shapes in each district to alternate quick beats and long arcs.
const shapes = [
  {name:'carol', lengths:[242,286,272], bells:[3,1,0], high:true},
  {name:'fork', lengths:[289,207,304], bells:[3,0,2], high:false},
  {name:'steps', lengths:[202,194,225,179], bells:[1,2,0,1], high:true},
  {name:'swoop', lengths:[308,276,216], bells:[1,0,2], high:false},
  {name:'gallop', lengths:[188,228,203,181], bells:[0,1,2,0], high:false},
  {name:'spire', lengths:[235,315,250], bells:[0,3,1], high:true},
  {name:'bridge', lengths:[251,246,303], bells:[2,0,3], high:false},
  {name:'peal', lengths:[210,200,195,195], bells:[2,2,1,1], high:true}
]
const districts = [
  [[0,2],[1,3],[5,4]],
  [[3,6],[2,5],[4,1]],
  [[7,5],[6,1],[2,7]]
]

export function compose(r) {
  const pick = n => Math.floor(r.rand()*n)
  const put = (type,x,y,extra) => r.items.push({type,x,y,...extra})
  while (r.roofs.at(-1).end < r.x + 1500) {
    const bar = r.verse++
    const district = Math.floor(bar/3)%3
    const difficulty = r.cozy ? 0 : Math.min(5,Math.floor(bar/3))
    const shape = shapes[bar === 0 ? 0 : districts[district][bar%3][pick(2)]]
    const start = r.roofs.at(-1).end
    const low = !shape.high
    let end = start
    const prizeIndex = shape.name==='steps'||shape.name==='spire' ? 1 : 0
    for (let j=0; j<shape.lengths.length; j++) {
      const prev = r.roofs.at(-1)
      const id = prev.id+1
      const tutorial = id===1
      const prize = j===prizeIndex
      const bells = shape.bells[j]
      end+=shape.lengths[j]
      const edge=end+(j===shape.lengths.length-1 || tutorial ? 0 : pick(21)-10)
      const dy = tutorial ? 0 : shape.name==='steps' && j<3 ? -13 : (pick(5)-2)*8
      const y = Math.max(-24,Math.min(22,prev.y+dy))
      const long = shape.name==='bridge' && j===1 && !r.cozy
      const gap = tutorial ? 42 : long ? 94 : 39+pick(16)+difficulty*6
      const x=prev.end+gap
      const roof={id, x, end:edge, y, district, shape:shape.name}
      r.roofs.push(roof)
      const mid=Math.round(prev.end+gap/2)
      const top=Math.min(prev.y,y)
      const center=Math.round((x+edge)/2)
      const banked = low && prize
      const hazard = !banked && id>2 && !long && pick(100)<(bells===0 ? 29 : 40)+difficulty*8

      // The star trail is an affordance for the next jump. Empty space
      // between phrases is intentional. Give the player a landing to read.
      put('star',prev.end-21,prev.y-44)
      if(!bells) {
        put('star',mid-10,top-64)
        put('star',mid+18,top-62)
      } else {
        const first=mid+5
        const rise=top-(tutorial?77:(banked?110:78)+pick(15))
        put('bell',first,rise)
        if(bells>=2) {
          put('bell',first+81,top-115)
          if(bells===3) put('bell',first+164,top-86)
        }
        if(!banked && bells===1) put('star',mid+39,top-49)
      }
      if(prize) {
        // The high gift sits on the arc of the second bell. A low gift
        // trades the upper scoring line for a deliberate landing.
        const gx=banked ? center+9 : mid+122
        const gy=banked ? y-16 : top-131
        put('gift',gx,gy,{index:bar, low:banked})
        put('star',gx-(banked?30:73),gy+(banked?-28:6))
        put('star',gx+30,gy+(banked?-28:6))
      } else if(hazard) {
        const hover=district===1 ? {hover:y-10} : {}
        put('coal',center,y-10,hover)
      } else if(!bells || edge-x>150) {
        put('star',center-15,y-43)
        put('star',center+15,y-43)
      }
      if(id%9===0 && !prize) put('heart',center,y-64)
      if(!bells && !banked) put('star',x+25,y-43)
    }
  }
}
