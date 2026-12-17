import {stamp} from './pixel.js'
import {drawFox} from './fox.js'

const ink='#12112f', cream='#ffffd6', amber='#ffbf31', red='#f53244'
const mint='#62ffe2', jade='#008788'
const round=Math.round

function paint(c) {
  function rect(x,y,w,h,tint) {
    c.fillStyle=tint
    c.fillRect(round(x),round(y),w,h)
  }
  function line(x,y,xx,yy,wide,tint) {
    const steps=Math.max(1,Math.ceil(Math.max(Math.abs(xx-x),Math.abs(yy-y))))
    for(let j=0;j<=steps;j++) rect(x+(xx-x)*j/steps,y+(yy-y)*j/steps,wide,wide,tint)
  }
  function star(x,y,size,tint) {
    rect(x-size,y,1+size*2,1,tint)
    rect(x,y-size,1,1+size*2,tint)
    rect(x,y,1,1,cream)
  }
  return {rect,line,star}
}

export function chimneyArt(c,x,y,p,target,t) {
  const {rect,line,star}=paint(c)
  c.save()
  c.translate(round(x),round(y))
  const lit=p.lit
  const rim=lit?amber:target?mint:'#9ca8d3'
  rect(-14,-20,28,22,ink)
  rect(-12,-18,24,18,'#93233c')
  for(let j=0;j<3;j++) {
    const yy=-14+j*5
    rect(-11,yy,22,4,j===0?'#aa2542':'#e94842')
    rect(j===1?-6:5,yy,2,4,'#6a193a')
    rect(-11,yy,2,4,'#ff9470')
  }
  rect(-18,-24,36,10,ink)
  rect(-16,-22,32,6,rim)
  rect(-13,-21,26,3,lit?'#fff3a2':'#451c41')
  rect(-17,-23,6,4,cream)
  rect(11,-22,5,7,cream)
  if(!lit) {
    const offset=round(Math.sin(t*6)*2)
    for(const s of [-1,1]){
      line(s*7,-35+offset,0,-28+offset,4,ink)
      line(s*7+1,-34+offset,1,-27+offset,2,target?mint:cream)
    }
    stamp(c,'gift',1,-48+offset,1.15)
    if(target) {
      for(const s of [-1,1]){
        rect(s*21,-26,2,17,mint)
        star(s*21,-27,3,cream)
      }
    }
  } else {
    for(let j=0;j<8;j++) {
      const progress=(t*1.2+j*.127)%1
      star(Math.sin(j*18+progress*3)*progress*22,-25-progress*46,2,j%2?amber:cream)
    }
    stamp(c,'heart',0,-34,1)
  }
  c.restore()
}

export function wreath(c,x,y,t,hit) {
  const {rect,star}=paint(c)
  c.save()
  c.translate(round(x),round(y))
  const rad=hit?34:28
  for(let pass=0;pass<2;pass++) for(let j=0;j<52;j++) {
    const angle=j*Math.PI/26
    const xx=round(rad*Math.cos(angle)),yy=round(rad*Math.sin(angle))
    if(!pass) rect(xx-5,yy-5,11,11,ink)
    else {
      rect(xx-4,yy-4,9,9,hit?'#ffc022':j%2?'#006055':'#0b9172')
      rect(xx-2,yy-4,6,3,hit?cream:'#5df5ba')
      if(j%4===0) {
        rect(xx-2,yy-1,5,5,hit?amber:red)
        rect(xx-1,yy,2,2,cream)
      }
    }
  }
  for(let j=0;j<5;j++) {
    const a=t*2+j*1.2566
    star(Math.cos(a)*rad,Math.sin(a)*rad,3,cream)
  }
  for(const s of [-1,1]){
    rect(s*6-5,-rad-6,11,12,ink)
    rect(s*6-4,-rad-4,9,8,red)
    rect(s*6-3,-rad-3,7,2,'#ff9d8b')
  }
  rect(-3,-rad-3,7,7,amber)
  if(!hit) stamp(c,'star',0,0,1.28)
  c.restore()
}

function stag(c,t) {
  const {rect,line}=paint(c)
  const tan='#d57b33', honey='#ffbd5b', brown='#834632'
  for(let i=0;i<4;i++) {
    const side=i%2?1:-1, phase=t*13+Math.floor(i/2)*1.25
    const hip=side*7, knee=hip+side*(3+5*Math.cos(phase))
    const hoof=knee+9*Math.cos(phase+.7)*side
    const lift=15+4*Math.sin(phase)
    for(let j=0;j<=1;j++){
      const k=j?i<2?brown:tan:ink
      line(hip-2+j,j,knee-2+j,8+j,5-2*j,k)
      line(knee-2+j,8+j,hoof-2+j,lift+j,4-2*j,k)
    }
    rect(hoof-3,lift+2,6,3,ink)
  }
  rect(-17,-8,10,7,ink)
  rect(-16,-8,7,4,cream)
  rect(-13,-8,25,16,ink)
  rect(-11,-9,21,18,ink)
  rect(-11,-6,22,12,tan)
  rect(-9,-7,19,3,honey)
  rect(0,3,9,4,cream)
  rect(-1,-8,4,15,red)
  rect(-1,-2,4,5,amber)
  line(5,-3,10,-16,9,ink)
  line(6,-3,11,-15,7,tan)
  line(10,-3,14,-13,4,cream)
  for(const s of [-1,1]) {
    const x=13+s*3
    for(let k=0;k<=1;k++) {
      const color=k?amber:ink, width=4-2*k
      line(x+k,-20,x+s*5+k,-30,width,color)
      line(x+s*4+k,-27,x+s*10+k,-31,width,color)
      line(x+s*9+k,-30,x+s*9+k,-35,width,color)
      line(x+s*3+k,-27,x+s*3+k,-34,width,color)
    }
  }
  rect(4,-22,9,6,ink)
  rect(5,-21,7,3,honey)
  rect(9,-22,15,14,ink)
  rect(19,-17,11,10,ink)
  rect(11,-20,11,10,tan)
  rect(15,-16,13,7,cream)
  rect(15,-19,5,6,ink)
  rect(17,-19,2,2,cream)
  rect(26,-17,5,4,ink)
  rect(8,-10,10,4,red)
  rect(13,-9,4,4,amber)
}

export function sleigh(c,x,y,t,scarf,reduced) {
  const {rect,line,star}=paint(c)
  c.save()
  c.translate(round(x),round(y))
  if(!reduced) for(let j=0;j<55;j++) {
    const d=(j*37+t*142)%109
    star(-28-d,3+Math.sin(d*.08+j*3)*d*.15,j%4===0?2:1,j%3?amber:cream)
  }
  // The harness hangs between the runner and the stag's collar.
  const bob=reduced?0:round(3*Math.sin(t*13))
  for(let j=0;j<32;j++) {
    const v=j/32
    rect(20+j,-6-11*v+6*Math.sin(v*Math.PI)+bob*v,2,2,amber)
  }
  c.save()
  c.translate(52,-13+bob)
  stag(c,t)
  c.restore()
  drawFox(c,-3,1,t,'idle',scarf)
  for(let j=0;j<2;j++){
    const shade=j?amber:ink
    const width=5-j*2
    line(-26,7+j,22,7+j,width,shade)
    line(22,7+j,29,j,width,shade)
    line(29,j,29,-5+j,width,shade)
    for(const s of [-14,12]) line(s+j,6,s+j,-4,width,shade)
  }
  rect(-26,-13,48,17,ink)
  rect(-30,-19,13,15,ink)
  rect(17,-17,9,17,ink)
  rect(-24,-10,44,12,'#a11441')
  rect(-28,-17,9,13,red)
  rect(18,-15,6,13,red)
  rect(-23,-11,45,8,red)
  rect(-24,-13,46,3,amber)
  rect(-28,-18,10,3,cream)
  rect(17,-16,9,3,amber)
  star(-3,-6,5,cream)
  for(const dx of [-13,7]) rect(dx,-6,3,3,amber)
  c.restore()
}

// The wyrm follows a travelling wave. Fins and belly plates follow each
// vertebra, and the face stays outside the player's jump corridor.
export function wyrm(c,w,h,r,t,reduced,camera,base) {
  const {rect,line,star}=paint(c)
  const d=r.wyrm, phase=reduced ? 0 : t
  const warm=!!d.resolved
  const light=warm?'#fffac3':'#dcffff'
  const mid=warm?'#ffad33':'#39e4fd'
  const shadow=warm?'#c33450':'#4d5bea'
  const elapsed=r.t-d.resolved
  const enter=reduced?0:Math.max(0,(d.left-1870)/140)
  const leave=warm && !reduced?Math.max(0,elapsed-.8)*1.55:0
  const px=round(w*(w<380?.65:.655)+94*enter+Math.cos(phase*1.55)*9)
  const py=round(h*(w<380?.36:.17)+Math.sin(phase*2.7)*5-leave*115)
  c.save()
  if(d.origin && r.t-d.flash<.34 && !reduced) {
    const progress=(r.t-d.flash)/.34
    const x=d.origin.x-camera, y=base+d.origin.y
    for(let j=0;j<10;j++) {
      const f=Math.max(0,progress-.021*j)
      star(x+(px-15-x)*f,y+(py-y)*f-Math.sin(Math.PI*f)*27,j<2?4:1,amber)
    }
  }
  c.translate(px,py)
  if(w<370) c.scale(.86,.86)
  for(let j=26;j>=0;j--){
    const x=j*6
    const y=Math.sin(j*.39+phase*4)*Math.min(14,j*1.6)
    const size=Math.max(2,10-Math.floor(j*.33))
    if(j%2===0) {
      line(x,y-size+1,x+5,y-size-8,4,ink)
      line(x+1,y-size+1,x+6,y-size-7,2,light)
    }
    rect(x-5,y-size,11,size*2+2,ink)
    rect(x-5,y-size+2,11,Math.max(2,size*2-2),shadow)
    rect(x-5,y-size+2,10,size-1,mid)
    rect(x-4,y+size-4,7,3,light)
    if(j%3===1) star(x,y-3,1,cream)
  }
  for(const side of [-1,1]) {
    const x=side*7-6
    line(x,-8,x+10,-26,6,ink)
    line(x+1,-8,x+11,-24,3,mid)
    line(x+1,-9,x+11,-24,1,light)
  }
  rect(-20,-14,25,26,ink)
  rect(-24,-10,31,20,ink)
  rect(-22,-10,26,18,shadow)
  rect(-18,-12,20,6,mid)
  rect(-23,-7,19,14,mid)
  rect(-32,-2,23,13,ink)
  rect(-30,0,22,9,mid)
  rect(-30,6,22,4,light)
  rect(-29,1,3,2,ink)
  rect(-20,-7,10,8,ink)
  rect(-18,-6,4,5,warm?amber:'#fc83b2')
  rect(-18,-6,2,2,cream)
  line(-22,-11,-9,-7,2,light)
  line(-7,1,7,-8,4,ink)
  line(-6,1,9,-8,2,light)
  rect(-19,5,10,2,ink)
  rect(-18,6,2,3,cream)
  for(let k=0;k<d.need;k++) {
    const x=-8+(k-(d.need-1)/2)*6
    rect(x-2,-17,5,5,ink)
    rect(x-1,-16,3,3,k<d.hits?amber:shadow)
    if(k<d.hits) star(x,-15,3,amber)
  }
  if(warm)stamp(c,'heart',-35,-14,1)
  if(!reduced && r.t-d.flash<.42) {
    const radius=(r.t-d.flash)*114
    for(let k=0;k<13;k++)star(-14+Math.cos(k*1.9)*radius,Math.sin(k*1.9)*radius,2,amber)
  }
  c.restore()
}
