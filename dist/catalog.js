import {groups as originalGroups,lessons as originals} from './lessons.js'
import {guides} from './guides.js'
import design from './design-data.js'
import systems from './systems-data.js'
import framework from './framework-data.js'
import rest from './rest-data.js'
import jpa from './jpa-data.js'
import hibernate from './hibernate-data.js'

export const groups=[...originalGroups,'Framework Modules','SOLID Principles','Design Patterns','Spring AI','Microservices','REST API','JPA','Hibernate']
export const groupOrder=[0,9,1,2,4,3,10,11,5,6,7,8]
export const groupIcons=['route','sprout','rocket','database','boxes','layers','puzzle','wand-sparkles','network','arrow-right-left','book-marked','hard-drive']
const lessonIcons=['box','workflow','combine','layers','book-marked','puzzle','network','sliders-horizontal','settings','git-branch','file-text','plug']
const original=originals.map(l=>{
  const [overview,mechanism,pitfall,task]=guides[l.id]
  return {...l,overview,mechanism,pitfall,task}
})
function normalize(data,index) {
  const group=groups.indexOf(data.group)
  const steps=variant=>data.steps.map(tuple=>{
    const [name,art,headline,body,detail,code,file='Java']=tuple.map(x=>Array.isArray(x)?x[variant]:x)
    return {name,art:group===7&&name.match(/model|chat|advisor/i)?'pip':art,headline,body,detail,code,file}
  })
  return {...data,group,steps,icon:lessonIcons[index%lessonIcons.length]}
}
export const lessons=original.concat([...framework,...design,...systems,...rest,...jpa,...hibernate].map(normalize)).sort((a,b)=>groupOrder.indexOf(a.group)-groupOrder.indexOf(b.group))
export function playgroundFor(l){
  if(l.id==='caching')return 'cache'
  if(l.id==='jpa'||l.id==='rest-pagination'||l.group===10||l.group===11)return 'fetch'
  if(l.group===7)return 'retrieval'
  if(l.group===8)return 'breaker'
  if([5,6].includes(l.group))return 'pricing'
  if(l.group===3||l.id==='jdbc-template')return 'checkout'
  if([1,2].includes(l.group))return 'beans'
  return 'pipeline'
}
