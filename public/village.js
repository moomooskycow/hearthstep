// Twelve goals share the same playfield. Claim them in any order.
// Progress is the best single run, so grinding never substitutes for a feat.
export const quests = [
  ['Candle Cottage','Deliver to a chimney','delivered',1],
  ['The Bell Tower','Link 4 bells before landing','maxChain',4],
  ['Ginger Mill','Dash on gold 5 times','perfects',5],
  ['Sleigh Barn','Launch a sleigh','flights',1],
  ['Holly House','Fly through all 3 wreaths','cleanFlights',1],
  ['Star Bakery','Collect 60 stars in one run','stars',60],
  ['Ember Forge','Dive onto a coal sprite','diveStomps',1],
  ['The Post Office','Make 3 deliveries with a chain of 2+','express',3],
  ['The Lantern Inn','Light 6 houses in a row without a hit','longest',6],
  ['Moon Chapel','Link 7 bells before landing','maxChain',7],
  ['Frost Keep','Charm the wyrm after 480 m','charms',1],
  ['Dawn Castle','Launch 3 sleighs in one run','flights',3]
]

export function litCount(profile) {
  return quests.filter((q,i)=>profile.village[i]>=q[3]).length
}

export function goal(profile) {
  const pin=profile.pin
  if(quests[pin] && !(profile.village[pin]>=quests[pin][3])) return pin
  return quests.findIndex((q,i)=>!(profile.village[i]>=q[3]))
}

export function track(r,profile) {
  if(!r.night || r.practice) return []
  const newly=[]
  quests.forEach(([, ,key,need],i)=>{
    if(r.cozy && i>=6) return
    const old=profile.village[i]||0
    const value=Math.min(need,r[key])
    if(value>old) {
      profile.village[i]=value
      if(value===need) newly.push(i)
    }
  })
  return newly
}

export function paintHouse(canvas,i,lit) {
  const c=canvas.getContext('2d')
  c.imageSmoothingEnabled=false
  const snow='#e2f7ff', ink='#121430'
  const wall=lit?['#b34348','#ab6542','#1d8180','#744aa8'][i%4]:'#2c3a64'
  const tile=lit?['#b91840','#724066','#20747a'][i%3]:'#465883'
  const window=lit?'#ffce42':'#162347'
  function rect(x,y,w,h,tint) { c.fillStyle=tint;c.fillRect(x,y,w,h) }
  function tower(x,y,width,height) {
    const left=x-Math.floor(width/2)
    rect(left-1,y-1,width+2,height+2,ink)
    rect(left,y,width,height,wall)
    rect(left+width-2,y,2,height,'#120d3f55')
    for(let n=0;n<width/2+2;n++) {
      rect(x-n-1,y-width/2+n-3,2*n+3,3,ink)
      rect(x-n,y-width/2+n-2,2*n+1,3,tile)
      rect(x-n,y-width/2+n-2,2,2,snow)
      rect(x+n,y-width/2+n-2,1,2,'#accdfa')
    }
    for(let yy=y+4;yy<=y+height-5;yy+=7) {
      for(const k of width>=12?[-3,3]:[0]) {
        rect(x+k-2,yy-1,5,6,ink)
        rect(x+k-1,yy,3,4,window)
        if(lit) rect(x+k-1,yy,3,2,'#fff7b6')
      }
    }
  }
  rect(1,30,42,2,'#99c7ed')
  rect(4,29,36,2,snow)
  if(i===11 || i===9 || i===1) {
    tower(22,9,9,20)
    tower(12,18,10,11)
    tower(32,18,10,11)
  } else {
    const h=i%3===2 ? 14:11
    rect(28,7,4,13,ink)
    rect(29,7,2,11,wall)
    rect(27,6,6,2,snow)
    if(i%2) tower(12,19,13,10)
    tower(22,29-h,18,h)
    if(!(i%2))tower(33,20,9,9)
  }
  if(i===2) {
    for(const s of [-1,1]) for(let j=0;j<15;j++){
      rect(14+j,8+(s===1?j:14-j),2,2,snow)
    }
    rect(20,14,4,4,ink)
  }
  rect(20,24,5,6,ink)
  rect(21,25,3,5,lit?'#ed4752':'#42516b')
  if(lit) {
    rect(5,5,7,1,'#fff287')
    rect(8,2,1,7,'#fff287')
    rect(7,4,3,3,'#fffadb')
  }
}
