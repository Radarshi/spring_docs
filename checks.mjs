import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lessons,groups,groupOrder,groupIcons,playgroundFor} from './dist/catalog.js'
import {labs} from './dist/experiments.js'
import {modules} from './dist/reference.js'
import index from './dist/packages.js'
import icons from './dist/assets/icons.js'
import {drawSprite,landscape} from './dist/world.js'

const seen=new Set()
let scenarios=0, steps=0, pixels=0
const canvas={offsetWidth:850,offsetHeight:320,getContext:()=>({
  createLinearGradient:()=>({addColorStop(){}}),
  fillRect(...args){ assert.ok(args.every(Number.isFinite));pixels++ }
})}
const html=readFileSync('./dist/index.html','utf8')
for(const [,name] of html.matchAll(/data-ico="([^"]+)"/g)) assert.ok(icons[name],name)
for(const [index,group] of groups.entries()){
  assert.ok(icons[groupIcons[index]])
  assert(groupOrder.includes(index))
  assert.ok(lessons.some(l=>l.group===index),group)
  for(const night of [true,false])landscape(canvas,night,index)
}
for(const l of lessons){
  assert(!seen.has(l.id))
  seen.add(l.id)
  assert.ok(icons[l.icon])
  const [question,options,right,why]=l.quiz
  assert.ok(question && options[right] && why)
  assert.equal(new URL(l.doc).protocol,'https:')
  assert(labs.some(x=>x.id===playgroundFor(l)),l.id)
  for(const key of ['overview','mechanism','pitfall','task']){
    assert(l[key].length>30,l.id+' '+key)
    assert.equal(l[key].split('~').length%2,1,l.id+' '+key)
  }
  assert.equal(l.options.length,2)
  assert.notDeepEqual(l.steps(0),l.steps(1))
  for(const variant of [0,1]){
    let count=0
    const trace=l.steps(variant)
    assert.equal(new Set(trace.map(t=>t.headline)).size,trace.length,l.id+' repeated step')
    for(const t of trace) {
      if(t.name)drawSprite(canvas,t.art,count++,l.group)
      else assert.ok(t.node>=0 && t.node<count,l.id)
      for(const field of ['headline','body','detail','code','file']) {
        assert.ok(t[field]?.trim(),l.id+' '+field)
        assert.ok(!t[field].includes('undefined'),l.id)
        assert.equal(t[field].split('~').length%2,1,l.id)
      }
      steps++
    }
    assert.ok(count>=3 && count<=5,l.id)
    scenarios++
  }
}
assert.ok(pixels>0)
console.log('Passed '+seen.size+' topics, '+scenarios+' scenarios, '+steps+' steps, all sprites and day/night palettes.')
const wins={
  fetch:{count:12,plan:'Batch',batch:4},beans:{primary:'Local',qualifier:'Remote'},
  pipeline:{stages:[0,1,2,3,4],id:'99'},checkout:{qty:3,pay:'Declined',tx:'On'},
  cache:{gap:1,evict:'On',ttl:9},pricing:{n:4,policy:'Member',wrap:'After'},
  retrieval:{q:'gift refund days',k:3,threshold:.9},breaker:{down:3,limit:1,wait:2}
}
for(const lab of labs) {
  assert.ok(icons[lab.icon])
  assert(seen.has(lab.topic))
  lab.art.forEach((art,i)=>drawSprite(canvas,art,i,lab.season))
  const config=Object.fromEntries(lab.fields.map(([key,,,value])=>[key,value]))
  assert.equal(lab.evaluate(config).win,false,lab.id+' initial')
  const result=lab.evaluate({...config,...wins[lab.id]})
  assert.equal(result.win,true,lab.id+' challenge')
  assert(result.trace&&result.code&&result.logs.length===3)
}
assert.equal(index.modules.length,Object.keys(modules).length)
for(const name of index.modules){
  assert.ok(modules[name.slice(7)],name)
  assert.ok(index.packages.some(([p,m,t])=>p&&m.includes(name)&&t.length>0))
}
assert.equal(index.packages.length,new Set(index.packages.map(p=>p[0])).size)
console.log('Verified '+labs.length+' challenge solutions and '+index.modules.length+' modules with '+index.packages.length+' packages.')
