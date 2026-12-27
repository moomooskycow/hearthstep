import test from 'node:test'
import assert from 'node:assert/strict'
import {Run} from '../public/run.js'

test('scrolling reuses roof art until delivery, resize or canvas restoration', async t => {
  const draws=[], created=[]
  const gradient=()=>({addColorStop(){}})
  function canvas() {
    const image=new EventTarget()
    created.push(image)
    const ctx={
      canvas:image, save(){}, restore(){}, translate(){}, clearRect(){}, fillRect(){},
      createRadialGradient:gradient, createLinearGradient:gradient,
      drawImage(tile,x,y){ draws.push({tile,x,y}) }
    }
    image.getContext=()=>ctx
    return image
  }
  const stage=canvas()
  globalThis.document={
    querySelector:()=>stage, querySelectorAll:()=>Array.from({length:3},()=>({style:{}})),
    createElement:canvas
  }
  let ratio=390/844
  t.after(()=>{
    delete globalThis.document
  })

  const {render,prepareFirstRoof}=await import('../public/stage.js')
  prepareFirstRoof(ratio)
  const prepared=created.at(-1)
  for(const mode of ['cozy','daily']) {
    draws.length=0
    render(new Run('winter',mode,undefined,4),'#f23d43',0,0,false,ratio)
    assert.ok(draws.some(({tile})=>tile===prepared))
  }
  const run=new Run('winter','cozy',undefined,4)
  const house=run.roofs.find(p=>p.stack)
  run.x=house.x
  function frame() {
    draws.length=0
    render(run,'#f23d43',1,0,false,ratio)
    const roof=draws.find(({tile})=>tile.width===house.end-house.x+8)
    assert.ok(roof)
    assert.equal(roof.y+roof.tile.height,stage.height)
    return roof
  }
  const first=frame()
  run.x+=10
  const moved=frame()
  assert.equal(moved.tile,first.tile)
  assert.equal(moved.x,first.x-10)
  house.lit=true
  const lit=frame()
  assert.notEqual(lit.tile,first.tile)
  assert.equal(frame().tile,lit.tile)
  ratio=390/720
  const resized=frame()
  assert.notEqual(resized.tile,lit.tile)
  resized.tile.dispatchEvent(new Event('contextrestored'))
  assert.notEqual(frame().tile,resized.tile)
})
