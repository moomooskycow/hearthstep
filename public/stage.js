import {chimneyArt, wreath, sleigh, wyrm} from './winter.js'
import { drawFox } from './fox.js'
import { stamp } from './pixel.js'
import { LEG, FINISH, FIRST_ROOF } from './run.js'

const canvas = document.querySelector('#stage')
const c = canvas.getContext('2d')
const scenes = [...document.querySelectorAll('.sky')]
const ink = '#100e2b'
const round = Math.round
const bulbs = ['#ff364b','#ffce32','#00db95','#70bfff','#ff4758','#ffe58a']
const tiles = ['#592143','#512555','#153353','#362551']
let w, h, base, menu, time, particles = [], shake = 0
const flakes = Array.from({ length: 180 }, () => [Math.random(), Math.random(), Math.random()])
const noise = n => Math.abs(Math.sin(n * 49.279 + 1.41) * 5732) % 1
const mod = (n, d) => (n % d + d) % d

function brush(c) {
  function box(x,y,width,height,color) {
    c.fillStyle = color
    c.fillRect(round(x), round(y), round(width), round(height))
  }

  function glow(x,y,r,color) {
    const g = c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0, color)
    g.addColorStop(1, 'transparent')
    box(x-r,y-r,r*2,r*2,g)
  }
  return {box,glow}
}
const {box,glow}=brush(c)

function sparkle(x,y,n,color) {
  box(x-n,y,2*n+1,1,color)
  box(x,y-n,1,2*n+1,color)
  if(n>2) box(x-1,y-1,3,3,'#fff')
}

function snow(box,x,y,length) {
  box(x-2,y-1,length+4,10,ink)
  box(x-4,y+2,length+8,6,ink)
  box(x-2,y,length+4,7,'#879fe2')
  box(x-3,y+2,length+6,3,'#c1e3ff')
  box(x,y,length,5,'#fcffff')
  for (let j=0; j<length; j+=3) {
    const n = noise(j)
    if(n>.58) box(x+j-1,y-1,5,3,'#fcffff')
    if(n<.55) box(x+j,y+3,3,n*5+1,'#d6edff')
    if(n<.22) {
      const len = 3+round(n*30)
      box(x+j,y+5,3,len,'#7f9cde')
      box(x+j,y+4,2,len-1,'#cdf3ff')
      box(x+j,y+4,1,len+2,'#e8fbff')
    }
  }
}

function lights(box,glow,x,y,length) {
  const bulbsToFlash=[]
  for(let j=0; j<length; j+=2) {
    const drop = 6*Math.sin(j%60/60*Math.PI)
    box(x+j,y+drop,2,1,ink)
    if(j%10===4) {
      const color = bulbs[(j-4)/10%6]
      box(x+j-1,y+drop+1,3,5,ink)
      glow(x+j,y+drop+4,7,color+'a8')
      box(x+j-1,y+drop+2,3,3,color)
      box(x+j,y+drop+3,1,1,'#fff')
      bulbsToFlash.push({x:x+j,y:round(y+drop+2),phase:j})
    }
  }
  return bulbsToFlash
}

// Keep the static pixels only as long as the run keeps this roof. Windows
// change when a parcel lands. The white twinkles still animate every frame.
const rooftops=new WeakMap()
const homeRoof={id:0}
function roofArt(p,width,depth) {
  const awake=p.stack?!!p.lit:undefined
  let tile=rooftops.get(p)
  if(!tile || tile.awake!==awake || tile.image.width!==width+8 || tile.image.height!==depth+1) {
    const image=document.createElement('canvas')
    // Include the four pixels of snow overhang and its top outline.
    image.width=width+8
    image.height=depth+1
    const flashes=paintRoof(image.getContext('2d'),width,p,awake)
    image.addEventListener('contextrestored',()=>rooftops.delete(p))
    tile={image,awake,flashes}
    rooftops.set(p,tile)
  }
  return tile
}

function roof(p,x,y,width=p.end-p.x) {
  const tile=roofArt(p,width,h-y)
  x=round(x)
  c.drawImage(tile.image,x-4,y-1)
  for(const bulb of tile.flashes) {
    if(Math.sin(time*3+bulb.phase)>.72) box(x-4+bulb.x,y-1+bulb.y,1,2,'white')
  }
}

function paintRoof(c,width,{id,district},awake) {
  const {box,glow}=brush(c)
  const x=4, y=1, h=c.canvas.height
  const tint = district===1?'#0f4846':district===2?'#514180':tiles[id%tiles.length]
  box(x,y+5,width,h-y,ink)
  box(x+3,y+9,width-6,h-y,tint)
  for(let k=0; k<7; k++) {
    const offset = (k%2)*8
    for(let j=offset+2; j<width-10; j+=16) {
      const a = x+j, b = y+8+k*7
      box(a,b,15,6,'#060c2866')
      box(a+1,b,13,4,'#f9797a29')
      box(a+2,b+3,10,1,'#100e3355')
      if(noise(j+k*51)>.79) box(a+1,b,9,1,'#ffad9324')
    }
  }
  box(x+2,y+34,width-4,3,ink)
  box(x,y+38,width,h, '#100e2bee')
  if(district===1) {
    for(let j=3; j<width-8; j+=9) {
      box(x+j,y+25,10,3,'#102c32')
      box(x+j,y+26,6,3,'#26825c')
      box(x+j+3,y+29,3,3,'#df2546')
    }
  }
  // Timbered façades continue down tall portrait screens.
  for(let floor=0; y+42+floor*48<h; floor++) {
    const top=y+42+floor*48
    box(x+4,top-4,width-8,46,'#211a39')
    box(x+5,top-3,width-10,2,'#352445')
    box(x+5,top+41,width-10,2,'#522b45')
    const columns=Math.max(1,Math.floor(width/48))
    for(let col=0;col<columns;col++) {
      const ax=round(x+(col+.5)*width/columns)
      const lit=awake ?? noise(id*73+floor*21+col)>.25
      const side=round(ax-width/columns/2)
      box(side,top-3,5,46,ink)
      box(side+1,top-2,2,44,'#39213a')
      box(ax-11,top+2,22,28,ink)
      box(ax-9,top+3,18,26,lit?'#9d4439':'#36355c')
      box(ax-8,top+5,16,23,lit?'#ffb43f':'#252545')
      box(ax-8,top+7,16,10,lit?'#ffe593':'#343863')
      if(lit) {
        glow(ax,top+18,24,'#ffb43a66')
        box(ax-8,top+5,2,21,'#ff724f')
        box(ax+6,top+5,2,21,'#ff724f')
      }
      box(ax-1,top+4,2,24,'#47213d')
      box(ax-9,top+15,17,2,'#47213d')
      box(ax-12,top+29,24,4,ink)
      box(ax-12,top+28,24,3,'#96a9e3')
      box(ax-10,top+28,19,1,'#ecfcff')
      if(floor && lit) {
        box(ax-9,top+30,19,4,'#0e554c')
        box(ax-3,top+30,6,4,'#d73947')
        box(ax-1,top+31,2,2,'#ffc053')
      }
    }
  }
  if(y+91<h) {
    const shade=c.createLinearGradient(0,y+74,0,h)
    shade.addColorStop(0,'#070e2d00')
    shade.addColorStop(1,'#070e2df2')
    box(x,y+74,width,h,shade)
  }
  snow(box,x,y,width)
  return lights(box,glow,x,y+11,width-3)
}

function parcel(x,y,size,tint,shade) {
  const s=size, d=round(s*.8)
  box(x-1,y-d-1,s+2,d+2,ink)
  box(x,y-d,s,d,shade)
  box(x,y-d,s*.74,d-2,tint)
  box(x-2,y-d,s+4,5,ink)
  box(x-1,y-d,s+2,3,tint)
  box(x,y-d,s,1,'#ffffff99')
  box(x+s*.4,y-d-1,4,d+1,'#ff9f21')
  box(x+s*.4,y-d-1,2,d,'#fff78a')
  for(const side of [-1,1]) {
    box(x+s*.4+side*4,y-d-4,5,4,'#f3851c')
    box(x+s*.4+side*4,y-d-5,4,3,'#ffdf53')
    box(x+s*.4+side*4+1,y-d-4,2,2,shade)
  }
}

function lantern(x,y) {
  box(x-3,y-39,6,39,ink)
  box(x-1,y-34,2,34,'#554065')
  box(x-5,y-6,10,6,ink)
  box(x-7,y-52,14,18,ink)
  box(x-9,y-52,18,3,ink)
  box(x-5,y-49,10,12,'#fb8b32')
  box(x-4,y-48,8,10,'#ffda53')
  box(x-2,y-47,4,9,'#fffcdc')
  box(x-5,y-55,10,4,ink)
  box(x-2,y-58,4,5,ink)
  box(x-5,y-56,10,2,'white')
  box(x-8,y-54,16,2,'#c0deff')
  box(x-5,y-31,10,3,'#db223f')
  box(x-6,y-26,9,2,'#188968')
  glow(x,y-44,27+Math.sin(time*3),'#ffb53799')
}

function titleScene(scarf) {
  const y=round(h*.835)
  const fox=round(w*.265)
  roof(homeRoof,-12,y,w+24)
  lantern(round(w*.095),y)
  if(w>280) parcel(round(w*.77),y,19,'#14b890','#0a655f')
  parcel(round(w*.827),y,27,'#ee304a','#8e1540')
  parcel(round(w*.895),y,14,'#7256da','#3a2c9e')
  box(fox-19,y,34,2,'#7d9eda')
  drawFox(c,fox,y,time,'idle',scarf)
  // A loose arc of gold shows the direction of play.
  for(let i=0;i<3;i++){
    const x = w*(.41+i*.075)
    const top = y-13-i*5+Math.sin(time*2.8-i)*1.7
    glow(x,top,13,'#ffbc2955')
    stamp(c,'star',x,top,.82)
    if(Math.sin(time*3+i*2)>.6) sparkle(x+5,top-5,2,'white')
  }
}

// All the distant houses share a snow-capped gable.
const gable=document.createElement('canvas')
gable.width=53
gable.height=27
function paintGable() {
  const {box}=brush(gable.getContext('2d'))
  for(let j=0;j<24;j++) {
    box(2+j,25-j,49-2*j,2+j,'#172557')
    box(1+j,23-j,51-2*j,3,'#6076bc')
  }
}
paintGable()
gable.addEventListener('contextrestored',paintGable)

function village(distance) {
  const scroll = distance*.39
  const size = 53
  for(let i=Math.floor(scroll/size)-1;i<(w+scroll)/size+1;i++){
    const r = noise(i), x = i*size-scroll, y = base+20+r*45
    box(x,y,size+1,h,'#13214b')
    c.drawImage(gable,round(x),round(y)-25)
    for(let j=0;j<3;j++){
      const tint = noise(i*4+j)>.5?'#ffae63':'#303964'
      box(x+7+14*j,y+4,7,12,tint)
      box(x+10+14*j,y+4,1,12,ink)
      box(x+7+14*j,y+9,7,1,ink)
    }
  }
}

function chevron(x,y,color) {
  for(let j=-3;j<=3;j++) box(x-Math.abs(j),y+j,2,1,color)
}

function item(i,x,y,target,gold,banked) {
  const coal = i.type==='coal', bell = i.type==='bell'
  if (!coal) y+=Math.sin(time*3+i.x*.03)*1.6
  if (i.type==='gift') {
    glow(x,y,26,banked?'#48eaffa8':'#ffc843e0')
    for (let j=0;j<3;j++) {
      const theta=time*1.8+j*2.1
      sparkle(x+Math.sin(theta)*16,y+Math.cos(theta)*14,j===1?2:1,'#fff8a2')
    }
    stamp(c,'gift',x,y,1.58)
    if(banked) {
      box(x+5,y+4,10,9,ink)
      box(x+6,y+7,2,2,'#6cffff')
      for(let j=0;j<5;j++)box(x+8+j,y+9-j,2,2,'#6cffff')
    }
    return
  }
  if (coal) {
    glow(x,y-3,22,'#ff3351af')
    if(i.hover!==undefined) {
      for(const side of [-1,1]) {
        for(let j=0;j<9;j++) {
          const ky = y-2+round(j*.8*Math.sin(time*15))
          box(x+side*(8+j),ky-3,2,8-Math.floor(j/2),ink)
          box(x+side*(8+j),ky-2,2,4-Math.floor(j/3),'#b6447c')
        }
      }
    }
    for(let j=0;j<3;j++) box(x+noise(i.x+j)*15-7,y-9-mod(time*11+j*7,16),1,2,'#ff945e')
  } else if (bell || i.type==='heart') {
    glow(x,y,23, bell?'#ffc322c0':'#ff3958b0')
    sparkle(x+8,y-7,2,'#fff')
  } else glow(x,y,11,'#ffb72185')
  if(target) {
    const dist=gold?15:17
    if(gold) glow(x,y,25,'#ffdb32e0')
    for(const a of [-1,1]) for(const b of [-1,1]) {
      const tint=gold?'#ffdb38':'#6cffff'
      box(x+a*dist-1,y+b*dist-b*3-1,4,6,ink)
      box(x+a*dist-a*3-1,y+b*dist-1,6,4,ink)
      box(x+a*dist,y+b*dist,2,-b*7,tint)
      box(x+a*dist,y+b*dist,-a*7,2,tint)
      if(gold) sparkle(x+a*dist,y+b*dist,3,'#fff6a8')
    }
  }
  stamp(c,i.type,x,y,coal?1.26:bell?1.3:1)
}

function race(r, scarf, reduced) {
  const camera = round(r.x - w*.24 - r.lead)
  c.save()
  if(!reduced && shake>0) c.translate(round(Math.sin(time*114)*shake*12),0)
  village(camera)
  if(r.wyrm && !r.flight) {
    if(!r.wyrm.resolved) box(0,0,w,h,'#2847a333')
    wyrm(c,w,h,r,time,reduced,camera,base)
  }
  const stack=r.chimney
  for(const p of r.roofs) {
    if (p.end<camera-8 || p.x>camera+w+8) continue
    roof(p,p.x-camera,base+p.y)
    if(p.stack && !r.flight) chimneyArt(c,p.stack-camera,base+p.y,p,stack===p,time)
  }
  if(r.marker && r.marker-camera>0 && r.marker-camera<w) {
    const mx=round(r.marker-camera)
    for(let k=0;k<10;k++) box(mx,base-115+k*12,1,6,'#caf3ffe0')
    box(mx-15,base-129,31,14,ink)
    c.fillStyle='#acfaff'
    c.font='12px Jersey, monospace'
    c.textAlign='center'
    c.fillText('BEST',mx,base-119)
  }
  if(r.flight) {
    box(0,0,w,h,'#100c4759')
    for(const hoop of r.flight.rings) {
      if(!hoop.passed || hoop.hit) wreath(c,hoop.x-camera,base+hoop.y-11,time,hoop.hit)
    }
  }
  if(!r.flight) for(const p of r.roofs) {
    if(!p.wide || p.edge-camera>w+30 || p.x-camera<0) continue
    const prev=r.roofs.find(a=>a.end===p.edge)
    if(!prev) continue
    const sx=round(p.edge-camera), sy=round(base+prev.y)
    glow(sx-16,sy-8,29,'#24ffff80')
    box(sx-36,sy-18,36,17,ink)
    for(let i=0;i<3;i++) chevron(sx-25+9*i,sy-10,'#6cffff')
    box(sx-36,sy-2,36,4,'#7affff')
    for(let j=10;j<p.x-p.edge-4;j+=12) {
      box(sx+j,sy+10,3,3,'#80eeff')
    }
    box(p.x-camera,base+p.y-1,28,4,'#7affff')
  }
  const target = r.target
  if(!r.flight) for(const i of r.items) if (!i.gone && i.x>camera-20 && i.x<camera+w+20) {
    item(i,i.x-camera,base+i.y,i===target,i===target && r.gold,r.banked?.[i.index])
    if(r.wyrm && !r.wyrm.resolved && i===target && r.gold) {
      sparkle(i.x-camera,base+i.y-23,4,'#ffea47')
    }
  }
  if(r.daily && FINISH-camera<w+24) {
    const x=FINISH-camera
    for(let n=-140;n<100;n+=6) {
      box(x,base+n,4,6,n%12?'#fff':'#e8213a')
    }
    stamp(c,'cup',x+4,base-145,1.5)
  }
  const x=round(r.x-camera), y=round(base+r.y)
  const ghost=!r.hideGhost && r.ghost?.run
  if(ghost && !ghost.done && Math.abs(ghost.x-r.x)+Math.abs(ghost.y-r.y)>18) {
    c.save()
    c.globalAlpha=.37
    const gx=round(ghost.x-camera), gy=round(base+ghost.y)
    glow(gx,gy-20,33,'#5fffff')
    if(ghost.flight) sleigh(c,gx,gy,time,'#81ffff',true)
    else drawFox(c,gx,gy,time,ghost.dash?'dash':ghost.floor?'run':ghost.vy<0?'jump':'fall','#81ffff')
    sparkle(gx-5,gy-42,3,'#72ffff')
    c.restore()
  }
  if(stack) {
    for(let j=1;j<9;j++) {
      const f=j/9
      const px=x+(stack.stack-r.x)*f, py=y-8+(stack.y-r.y-12)*f*f-12*Math.sin(Math.PI*f)
      box(px-1,py-1,4,4,ink)
      box(px,py,2,2,'#60ffcb')
    }
    glow(stack.stack-camera,base+stack.y-20,36,'#61ffca77')
  } else if(r.saveWindow || target) {
    const color=r.saveWindow?'#a7ffff':r.gold?'#ffe471':'#64fffb'
    const dx=target ? target.x-r.x : 53
    const dy=target ? target.y-r.y+14 : -12
    for(let d=24; d<dx-14; d+=9) {
      box(x+d-1,y-15+dy*d/dx-1,4,4,ink)
      box(x+d,y-15+dy*d/dx,2,2,color)
    }
    if(!target && r.saveWindow) {
      chevron(x+28,y-20,color)
      chevron(x+34,y-20,color)
    }
  }
  if(r.dive || r.plunging) {
    for(let j=-2;j<=2;j++) {
      const d=(r.dive?.to-r.dive?.from)||0
      for(let k=0;k<12;k++) box(x+j*5-k*d/56,y-21-k*3,2,2,j%2?'#68ffe3':'#fff6a1')
    }
  }
  if(r.rush>0 || r.dash) {
    const flame=r.rush>0?'#ffda46':'#4fe9ff'
    for(let j=0;j<4;j++){
      const width=(r.dash?54:34)+round(8*Math.cos(time*17+j))
      const streak=y-7-j*5
      for(let step=0;step<width;step+=3){
        c.globalAlpha=(1-step/width)*.85
        box(x-7-step,streak+Math.sin(time*15-step/6)*2,4,j===2?3:2,j%2===0?flame:'#fffbd4')
      }
    }
    c.globalAlpha=1
  }
  if(r.shield>0 || r.dash || r.rush>0) glow(x,y-14,38,r.rush>0?'#ffed6ac9':'#60eaffac')
  if(r.floor) box(x-18,y,34,2,'#6d8bcd')
  if(r.shield>0 && !reduced) c.globalAlpha=.78+.22*Math.sin(time*26)
  const pose = r.done==='coal'?'hurt':r.dash?'dash':r.floor?'run':r.vy<0?'jump':'fall'
  if(r.trail && !reduced) {
    for(let j=0;j<24;j++) {
      const dx=(j*9+time*116)%88
      sparkle(x-20-dx,y-20+Math.sin(j+dx/19)*dx*.19,1+j%3,bulbs[j%6])
    }
  }
  if(r.flight) sleigh(c,x,y,time,scarf,reduced)
  else drawFox(c,x,y,time,pose,scarf)
  c.globalAlpha=1
  if(!r.flight && !r.floor && r.airStep && !r.dash) sparkle(x-11,y+4,3,'#6afff6')
  if(r.cue && !r.done) {
    c.font='13px Jersey, monospace'
    c.textAlign='center'
    const width=round(c.measureText(r.cue).width)+12
    const cy=Math.max(52,y-54)
    box(x-width/2,cy-8,width,16,ink)
    c.fillStyle=r.gold?'#ffdb33':r.saveWindow || target?'#8cffff':'#ffec9f'
    c.fillText(r.cue,x,cy+4)
  }
  for(const p of particles) {
    c.globalAlpha = Math.min(1,p.life*4)
    if(p.label) {
      c.font='15px Jersey, monospace'
      c.textAlign='center'
      c.lineWidth=3
      c.strokeStyle=ink
      c.strokeText(p.label,round(p.x-camera),Math.max(39,round(base+p.y)))
      c.fillStyle=p.color
      c.fillText(p.label,round(p.x-camera),Math.max(39,round(base+p.y)))
    } else if(p.star) sparkle(p.x-camera,base+p.y,2,p.color)
    else box(p.x-camera,base+p.y,p.size,p.size,p.color)
  }
  c.restore()
}

export function burst(name,x,y,n) {
  if(name==='frost'||name==='escape'||name==='drop') return
  if (name==='hurt') shake=.23
  const label = name==='ring'?'+350':name==='perfect'?'Perfect! ×'+n:name==='stomp'?'+40':null
  const color = {light:'#7affdb',express:'#ffe776',flight:'#ffd358',ring:'#fff345',sweep:'#93fff4',dive:'#58ffd9',gift:'#ffdd75',perfect:'#fff78b',rush:'#ffe791',star:'#ffdd43',dash:'#55fffd',bell:'#ffe469',hurt:'#ff435a',heart:'#ff6575',stomp:'#ff8c28'}[name] || '#effaff'
  if(label) particles.push({x:x-29,y:y-43,vx:16,vy:-43,color,label,life:.78})
  if(name==='light'||name==='express'||name==='sweep') {
    for(let j=0;j<46;j++) {
      const angle=Math.PI*2*j/46
      particles.push({x,y:y-18,life:.69,vx:115*Math.cos(angle),vy:-75+93*Math.sin(angle),
        size:3,color:j%2?'#ffe366':'#62ffcb',star:true})
    }
  }
  const count = name==='star'?5:['perfect','bell','gift','hurt'].includes(name)?22:10
  for(let j=0;j<count;j++) {
    const angle=Math.random()*Math.PI*2, speed=15+Math.random()*69
    particles.push({x,y,life:.15+Math.random()*.35,vx:Math.sin(angle)*speed,vy:Math.cos(angle)*speed-26,
      size:j%3+1,color:j%2?color:'#fff',star:j%4===0})
  }
}

const gameHeight=ratio=>round(Math.max(300,292/ratio))
const ground=(height,ratio)=>round(height*(ratio<.9?.69:.735))
export function prepareFirstRoof(ratio) {
  const height=gameHeight(ratio)
  roofArt(FIRST_ROOF,FIRST_ROOF.end-FIRST_ROOF.x,height-ground(height,ratio))
}

export function render(r,scarf,t,dt,reduced,ratio) {
  time=t
  const height = r ? gameHeight(ratio) : round(Math.max(236,216/ratio))
  const width = round(height*ratio)
  if(width!==w || height!==h || menu!==!r){
    w=canvas.width=width
    h=canvas.height=height
    c.imageSmoothingEnabled=false
    base=ground(h,ratio)
    menu=!r
    particles=[]
  }
  if(r?.t<.02) particles=[]
  c.clearRect(0,0,w,h)
  const section = r?.practice ? 2 : r ? r.leg%3 : 0
  const progress = r ? Math.min(1,(r.x - r.leg * LEG)/170) : 1
  for(let i=0;i<3;i++){
    const el=scenes[i]
    const previous = r && r.leg>0 && i===(section+2)%3 && progress<1
    el.style.zIndex=i===section?'1':'0'
    el.style.opacity=previous?'1':i!==section?'0':r?.leg?String(progress):'1'
    el.style.transform=r && !reduced ? 'translateX('+(-3*Math.sin(r.x*.00086))+'%) scale(1.07)' : ''
  }
  if(r){
    shake = Math.max(0,shake-dt)
    particles = particles.filter(p => {
      if(reduced && !p.label) return false
      p.life-=dt
      p.x+=p.vx*dt
      p.y+=p.vy*dt
      if(!p.label) p.vy+=100*dt
      return p.life>0
    })
    if(!reduced && dt && (r.dash || r.rush>0 || (r.floor && Math.random()<.48))) {
      particles.push({x:r.x-13,y:r.y-(r.floor?1:Math.random()*25),life:.24,vx:-36,vy:-24,size:2,
        color:r.rush>0?'#ffed76':'#a2f8ff',star:!!r.dash})
    }
    race(r,scarf,reduced)
  } else titleScene(scarf)
  const breeze = reduced?0:time
  for(const [a,b,d] of flakes.slice(0,r?90:160)){
    const x=mod(w*a+Math.sin(breeze*d+b*30)*6-breeze*5-(r && !reduced ? r.x*(.06+.15*d):0),w)
    const y=mod(h*b+breeze*(5+d*16),h)
    if(!r && d>.97 && y<h*.55) {
      sparkle(x,y,Math.sin(3*breeze+55*d)>0?2:1,'#fffbc2')
    } else box(x,y,d>.91?2:1,d>.91?2:1,d>.65?'#ffffffcd':'#e9fcff77')
  }
}
