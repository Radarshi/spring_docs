import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lessons,groups} from './dist/lessons.js'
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
  assert.ok(lessons.some(l=>l.group===index),group)
  for(const night of [true,false])landscape(canvas,night,index)
}
for(const l of lessons){
  assert(!seen.has(l.id))
  seen.add(l.id)
  assert.ok(icons[l.icon])
  const [question,options,right,why]=l.quiz
  assert.ok(question && options[right] && why)
  assert.ok(l.doc.startsWith('https://docs.spring.io/'))
  assert.equal(l.options.length,2)
  assert.notDeepEqual(l.steps(0),l.steps(1))
  for(const variant of [0,1]){
    let count=0
    const trace=l.steps(variant)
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
