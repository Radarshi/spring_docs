import icons from './assets/icons.js'
import {landscape,drawSprite} from './world.js'
import {groups,groupOrder,lessons,groupIcons,playgroundFor} from './catalog.js'
import {startLab} from './playground.js'
import {showIndex} from './reference.js'
import {practice,overview,compare} from './study.js'

const $=s=>document.querySelector(s)
const all=s=>Array.from(document.querySelectorAll(s))
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const rich=s=>esc(s).replace(/~([^~]+)~/g,'<code>$1</code>')
const ico=name=>'<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>'
const setTitle=(el,title)=>{el.title=title;el.setAttribute('aria-label',title)}
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
const readSet=key=>{try{return new Set(JSON.parse(localStorage.getItem('scope-'+key)))}catch{return new Set()}}
const save=(key,value)=>{try{localStorage.setItem('scope-'+key,value)}catch{notice('Changes will last for this tab only.')}}
const saved=readSet('saved'), done=readSet('done')
const topicById=id=>lessons.find(l=>l.id===id)
const scene=$('#scene'), sky=$('#sky'), tooltip=$('#hover'), modal=$('#library')
const night=()=>document.documentElement.dataset.theme==='dark'
let topic,trace,islands,coords,step=0,tab='explain',answer=-1,playing=false,timer,toastTimer,packetMotion
let expanded=false,unfold=false
let leaveView=()=>{},route='',lastTopic=lessons[0].id
const helpers={ico,rich,esc,night,save,readSet,highlight,notice,lessons}
all('[data-ico]').forEach(el=>el.insertAdjacentHTML('afterbegin',ico(el.dataset.ico)))
function notice(text){
  clearTimeout(toastTimer)
  $('#toast').hidden=false
  $('#toast').textContent=text
  toastTimer=setTimeout(()=>$('#toast').hidden=true,2300)
}
function navigation(){
  $('#tree').innerHTML='<div class="treeHead">Topics</div>'+groupOrder.map(i=>{
    const name=groups[i]
    const children=lessons.filter(l=>l.group===i)
    return '<section class="group"><button aria-expanded="false">'+ico(groupIcons[i])+'<span>'+name+'</span><small>'+children.length+'</small>'+ico('chevron-down')+'</button><div>'+
      children.map(l=>'<a href="#'+l.id+'" data-link="'+l.id+'">'+esc(l.title)+'</a>').join('')+'</div></section>'
  }).join('')
  all('.group>button').forEach(btn=>btn.onclick=()=>{
    const open=btn.getAttribute('aria-expanded')==='false'
    all('.group>button').forEach(el=>el.setAttribute('aria-expanded',el===btn&&open))
    btn.scrollIntoView({block:'nearest'})
  })
}
function sync(){
  for(const el of all('[data-link]')){
    const id=el.dataset.link
    el.setAttribute('aria-current',!route&&id===topic.id?'page':'false')
    el.querySelector('.done')?.remove()
    if(done.has(id))el.insertAdjacentHTML('beforeend',ico('check').replace('ico','ico done'))
  }
  const n=lessons.filter(l=>done.has(l.id)).length
  $('#progress').innerHTML='<div class="progressTitle">Your progress <span>'+n+' / '+lessons.length+' topics</span></div><div class="meter"><div style="width:'+n*100/lessons.length+'%"></div></div>'
  const complete=done.has(topic.id), bookmarked=saved.has(topic.id)
  $('#complete').innerHTML=ico(complete?'circle-check':'circle')+'<span>'+(complete?'Completed':'Mark complete')+'</span>'
  setTitle($('#complete'),complete?'Mark incomplete':'Mark complete')
  $('#complete').setAttribute('aria-pressed',complete)
  $('#save').setAttribute('aria-pressed',bookmarked)
  setTitle($('#save'),bookmarked?'Remove from saved':'Save topic')
}
function toggle(set,key){
  if(set.has(topic.id)) set.delete(topic.id)
  else set.add(topic.id)
  save(key,JSON.stringify([...set]))
  sync()
}
$('#save').onclick=()=>{toggle(saved,'saved');notice(saved.has(topic.id)?'Topic saved':'Removed from saved')}
$('#complete').onclick=()=>toggle(done,'done')
function openTopic(){
  if(expanded)fullscreen()
  if(playing)stop()
  leaveView()
  leaveView=()=>{}
  const [slug,param]=location.hash.slice(1).split('/')
  route=['playground','packages'].includes(slug)?slug:''
  topic=topicById(slug)||topicById(lastTopic)
  $('#lesson').hidden=!!route
  $('#extra').hidden=!route
  $('#extra').replaceChildren()
  for(const el of all('[data-route],[data-explore]'))el.classList.toggle('selected',(el.dataset.route||'')===route)
  sync()
  window.scrollTo(0,0)
  if(route){
    document.title=(route==='packages'?'Packages':'Playground')+' · SpringScope'
    leaveView=(route==='packages'?showIndex:startLab)($('#extra'),param,helpers)
    return
  }
  lastTopic=topic.id
  document.title=topic.title+' · SpringScope'
  $('#category').textContent=groups[topic.group]
  $('h1').textContent=topic.title
  $('#summary').textContent=topic.summary
  $('#docs').href=topic.doc
  $('#tryLab').href='#playground/'+playgroundFor(topic)
  const following=lessons[(lessons.indexOf(topic)+1)%lessons.length]
  $('#following').textContent='Next · '+following.title
  $('#following').href='#'+following.id
  $('#scenario').innerHTML=topic.options.map((name,i)=>'<option value="'+i+'">'+esc(name)+'</option>').join('')
  const active=$('[data-link="'+topic.id+'"]')
  all('.group>button').forEach(el=>el.setAttribute('aria-expanded',el.parentNode.contains(active)))
  active.scrollIntoView({block:'nearest'})
  answer=-1
  tab='overview'
  unfold=false
  buildTrace()
  window.scrollTo(0,0)
}
function buildTrace(){
  stop()
  const variant=Number($('#scenario').value)
  const title=topic.options[variant]
  $('#choice').classList.toggle('request',title.startsWith('GET '))
  $('#choice').innerHTML=esc(title).replace(/^GET /,'<b>GET</b>')
  trace=topic.steps(variant)
  islands=[]
  for(const [index,t] of trace.entries()){
    if(t.name){t.node=islands.length;islands.push({...t,index})}
  }
  $('#nodes').replaceChildren()
  islands.forEach((node,i)=>{
    const button=document.createElement('button')
    button.className='island'
    button.innerHTML='<canvas aria-hidden="true"></canvas><span>'+esc(node.name)+'</span>'
    button.setAttribute('aria-label',node.name+' · '+node.headline)
    drawSprite(button.querySelector('canvas'),node.art,i,topic.group)
    button.onpointerenter=e=>{if(e.pointerType==='mouse')showHint(i)}
    button.onpointerleave=hideHint
    button.onfocus=()=>{if(button.matches(':focus-visible'))showHint(i)}
    button.onblur=hideHint
    button.onclick=e=>{
      stop()
      const current=trace[step].node===i
      const target=current?step:node.index
      if(tab!=='code')tab='explain'
      move(target)
      if(e.pointerType==='touch' || e.pointerType==='pen')showHint(i)
    }
    $('#nodes').append(button)
  })
  $('#steps').innerHTML=trace.map((_,i)=>'<button></button>').join('')
  all('#steps button').forEach((b,i)=>{
    setTitle(b,(i+1)+' · '+trace[i].headline)
    b.onclick=()=>{stop();move(i)}
  })
  step=0
  layout()
  move(0,true)
}
function layout(){
  if(!topic||route)return
  hideHint()
  packetMotion?.cancel()
  landscape(sky,night(),topic.group)
  const w=scene.clientWidth,h=scene.clientHeight,n=islands.length
  const patterns={
    5:[[17,32],[50,29],[83,32],[68,68],[31,68]],
    4:[[25,31],[75,31],[75,68],[25,68]],
    3:[[23,34],[77,34],[50,68]]
  }
  const short=w<621
  const points=short?patterns[n]:islands.map((_,i)=>[11+78*i/(n-1),[49,38,48,38,49][i]])
  coords=points.map(([x,y])=>[w*x/100,h*y/100])
  all('.island').forEach((button,i)=>{
    button.style.left=points[i][0]+'%'
    button.style.top=points[i][1]+'%'
  })
  $('#paths').innerHTML=coords.slice(1).map(([x,y],i)=>{
    const [x1,y1]=coords[i]
    const bend=short?0:(i%2?1:-1)*Math.min(22,h*.055)
    return '<path d="M'+x1+' '+y1+' Q'+(x1+x)/2+' '+((y1+y)/2+bend)+' '+x+' '+y+'"/>'
  }).join('')
  highlightPaths()
}
function highlightPaths(){
  all('#paths path').forEach((p,i)=>p.classList.toggle('travelled',trace.slice(0,step+1).some(t=>t.node>i)))
}
function showHint(i){
  const t=trace[step].node===i?trace[step]:islands[i]
  tooltip.innerHTML='<strong>'+esc(t.headline)+'</strong>'+rich(t.body)
  tooltip.hidden=false
  const [x,y]=coords[i],w=tooltip.offsetWidth,h=tooltip.offsetHeight,ww=scene.clientWidth,hh=scene.clientHeight
  const gap=all('.island')[i].offsetWidth*.52+8
  const clamp=(num,max)=>Math.max(10,Math.min(num,max-10))
  let left=x+gap,top=y-h/2
  if(left+w>ww-10)left=x-gap-w
  if(left<10){
    left=x-w/2
    top=y<hh/2?y+gap+27:y-gap-h
    if(ww>620) {
      left=x>ww/2?10:ww-w-10
      top=y-h/2
    }
  }
  tooltip.style.left=clamp(left,ww-w)+'px'
  tooltip.style.top=clamp(top,hh-h)+'px'
}
function hideHint(){tooltip.hidden=true}
document.addEventListener('pointerdown',hideHint)
function sendPacket(from,to) {
  packetMotion?.cancel()
  if(from===to||reduce.matches)return
  const route=all('#paths path')
  const positions=[]
  for(let i=from;i!==to;i+=Math.sign(to-from)){
    const line=route[to>from?i:i-1]
    for(let k=0;k<=14;k++){
      const {x,y}=line.getPointAtLength(line.getTotalLength()*(to>from?k:14-k)/14)
      positions.push({transform:'translate('+x+'px,'+y+'px)',opacity:1})
    }
  }
  positions[0].opacity=positions.at(-1).opacity=0
  packetMotion=$('#packet').animate(positions,{duration:Math.min(950,650/Number($('#rate').value)),easing:'ease-in-out'})
}
function move(i,initial=false){
  if(!initial&&tab!=='code')tab='explain'
  hideHint()
  const before=trace[step].node
  step=Math.max(0,Math.min(trace.length-1,i))
  const current=trace[step]
  if(step===trace.length-1)stop()
  all('.island').forEach((el,j)=>el.setAttribute('aria-current',j===current.node?'step':'false'))
  highlightPaths()
  sendPacket(before,current.node)
  all('#steps button').forEach((el,j)=>{
    el.setAttribute('aria-current',j===step?'step':'false')
    el.classList.toggle('filled',j<=step)
  })
  $('#prev').disabled=step===0
  $('#next').disabled=step===trace.length-1
  $('#counter').textContent='Step '+(step+1)+' of '+trace.length
  $('#caption').innerHTML='<strong>'+esc(current.headline)+'</strong>'+rich(current.body)
  player()
  content()
}
function player(){
  const last=trace&&step===trace.length-1
  $('#play').innerHTML=ico(playing?'pause':last?'rotate-ccw':'play')+(playing?'Pause':last?'Replay':step?'Resume':'Play flow')
  $('#play').setAttribute('aria-pressed',playing)
  $('#play').classList.toggle('replay',Boolean(last))
  $('#liveStep').hidden=!playing && !step
  if(trace)$('#liveStep span').textContent=trace[step].headline
  if(!playing)$('#liveStep i').getAnimations().forEach(a=>a.cancel())
}
function stop(){clearTimeout(timer);playing=false;player()}
function schedule(){
  clearTimeout(timer)
  if(!playing)return
  const duration=4200/Number($('#rate').value)
  const bar=$('#liveStep i')
  bar.getAnimations().forEach(a=>a.cancel())
  if(!reduce.matches)bar.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],duration)
  timer=setTimeout(()=>{move(step+1);schedule()},duration)
}
function play(){
  if(playing)return stop()
  if(tab!=='code'){tab='explain';content()}
  if(step===trace.length-1)move(0)
  playing=true
  player()
  schedule()
}
$('#play').onclick=play
$('#prev').onclick=()=>{stop();move(step-1)}
$('#next').onclick=()=>{stop();move(step+1)}
$('#reset').onclick=()=>{stop();move(0)}
$('#rate').onchange=()=>{$('#speed').textContent=$('#rate').value+'×';schedule()}
$('#rate').onchange()
$('#scenario').onchange=()=>{buildTrace()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
function fullscreen(){
  expanded=!expanded
  document.body.classList.toggle('enlarged',expanded)
  $('#expand').innerHTML=ico(expanded?'minimize':'maximize')
  setTitle($('#expand'),expanded?'Exit expanded view':'Expand visualization')
  $('header').inert=expanded
  $('aside').inert=expanded
  for(const e of all('article > :not(#simulation)'))e.inert=expanded
  hideHint()
  $('#expand').focus({preventScroll:true})
}
$('#expand').onclick=fullscreen
function theme(){
  $('#mode').innerHTML=ico(night()?'sun':'moon')
  setTitle($('#mode'),night()?'Switch to light mode':'Switch to dark mode')
  if(topic&&!route)landscape(sky,night(),topic.group)
  if(route)window.dispatchEvent(new Event('scope-theme'))
}
$('#mode').onclick=()=>{
  document.documentElement.dataset.theme=night()?'light':'dark'
  save('theme',document.documentElement.dataset.theme)
  theme()
}

function highlight(code) {
  const pattern=/("[^"\n]*"|'[^'\n]*'|\/\/[^\n]*|--[^\n]*|@[\w]+|\b(?:public|private|long|int|void|boolean|if|else|return|class|extends|implements|interface|final|static|try|throw|new|throws|finally|true|false|record|const|await|FROM|SELECT|WHERE|GET|UPDATE|INTO|INSERT|VALUES|SET|ROLLBACK|COMMIT)\b)/g
  return code.split(pattern).map((part,i)=>{
    if(i%2===0)return esc(part)
    const tag=part.match(/^['"]/) ? 'strong':part.match(/^(\/\/|--)/)?'em':'b'
    return '<'+tag+'>'+esc(part)+'</'+tag+'>'
  }).join('')
}
function content(){
  all('[data-tab]').forEach(b=>{
    b.classList.toggle('selected',b.dataset.tab===tab)
    b.setAttribute('aria-pressed',b.dataset.tab===tab)
  })
  const output=$('#content'), current=trace[step]
  const title='<div class="stepTitle"><span class="badge">Step '+(step+1)+'</span><h2>'+esc(current.headline)+'</h2></div>'
  const variant=Number($('#scenario').value)
  if(tab==='overview'){
    overview(output,topic,variant,helpers,()=>{ $('#scenario').value=String(1-variant);buildTrace() })
  }else if(tab==='explain'){
    output.innerHTML=title+'<p>'+rich(current.body)+'</p><details '+(unfold?'open':'')+'><summary>'+ico('lightbulb')+'Under the hood'+ico('chevron-down')+'</summary><p>'+rich(current.detail)+'</p></details>'
    $('#content details').ontoggle=e=>{if(e.target.isConnected)unfold=e.target.open}
    output.insertAdjacentHTML('beforeend','<div class="stepLinks"><button id="viewStepCode">'+ico('code-xml')+'View code for this step</button><a href="#playground/'+playgroundFor(topic)+'">'+ico('flask-conical')+'Open playground</a></div>')
    $('#viewStepCode').onclick=()=>$('[data-tab="code"]').click()
  }else if(tab==='code'){
    output.innerHTML=title+'<div class="codeBox"><div>'+esc(current.file)+' · '+esc(islands[current.node].name)+'<button id="copy">'+ico('copy')+'Copy</button></div><pre tabindex="0">'+highlight(current.code)+'</pre></div>'
    compare(output,topic,variant,step,helpers)
    $('#copy').onclick=async()=>{
      const code=current.code
      stop()
      try{await navigator.clipboard.writeText(code);notice('Code copied')}
      catch{
        const selection=getSelection()
        selection.selectAllChildren($('pre'))
        notice('Code selected. Use your device’s copy command.')
      }
    }
  }else{
    const [q,options,right,why]=topic.quiz
    output.innerHTML='<h2>'+esc(q)+'</h2><div class="answers">'+options.map((a,i)=>{
      const selected=i===answer,correct=i===right
      return '<button class="'+(selected?(correct?'correct':'incorrect'):'')+'" aria-pressed="'+selected+'">'+ico(selected?(correct?'circle-check':'x'):'circle')+esc(a)+'</button>'
    }).join('')+'</div>'+(answer>=0?'<p><strong>'+(answer===right?'Correct. ':'Try again. ')+'</strong>'+esc(why)+'</p>':'')
    all('.answers button').forEach((b,i)=>b.onclick=()=>{
      answer=i;content();all('.answers button')[i].focus({preventScroll:true})
    })
    practice(output,topic,variant,trace,helpers)
  }
}
all('[data-tab]').forEach(b=>b.onclick=()=>{
  tab=b.dataset.tab
  if(['overview','quiz','code'].includes(tab))stop()
  content()
})
const glossary=[
  ['ApplicationContext','The Spring container that manages bean definitions, instances, events and configuration.','startup'],
  ['Auto-configuration','Boot configuration that applies when its conditions match the application.','auto-configuration'],
  ['Bean','An object created or otherwise managed by the Spring container.','lifecycle'],
  ['Bean definition','A recipe Spring uses to construct, configure and manage a bean.','lifecycle'],
  ['Cache hit','A lookup that returns a stored value without repeating the computation.','caching'],
  ['Controller','A web component whose handler methods receive mapped requests.','request-lifecycle'],
  ['Dependency injection','A way to supply objects with their collaborators through constructors, factory methods or properties.','injection'],
  ['DispatcherServlet','The front controller coordinating the Spring MVC request processing pipeline.','request-lifecycle'],
  ['DTO','A data transfer object carrying a specific set of values across a boundary.','request-lifecycle'],
  ['EntityManager','The JPA interface used to find and manage entities in a persistence context.','jpa'],
  ['Environment','Spring’s abstraction over active profiles and property sources.','profiles'],
  ['Filter','A servlet component that can wrap or stop a request before MVC selects a handler.','filters'],
  ['HandlerInterceptor','An MVC extension point with callbacks around a selected handler.','filters'],
  ['IoC','Inversion of control. The framework coordinates object creation and collaboration.','injection'],
  ['JPA','Jakarta Persistence, the standard API for mapping Java entities to persistent data.','jpa'],
  ['Message converter','A component that reads or writes HTTP bodies in a supported representation, such as JSON.','request-lifecycle'],
  ['Pointcut','A selection rule for where an aspect’s behavior should apply.','aop'],
  ['ProblemDetail','A structured way to describe an HTTP error to an API client.','exceptions'],
  ['Profile','A named group of configuration that can be activated for an environment.','profiles'],
  ['Prototype','A scope that supplies a new instance for each bean lookup.','scopes'],
  ['Proxy','An intermediary that can intercept calls to a target and apply additional behavior.','aop'],
  ['Repository','An interface that gives application code access to stored domain objects.','jpa'],
  ['Rollback','A transaction outcome that discards changes made in the transaction.','transactions'],
  ['Service','An application component that coordinates a use case or business rule.','request-lifecycle'],
  ['Singleton','The default scope, sharing one instance per bean definition in a Spring container.','scopes'],
  ['Transaction','A boundary around work that can commit or roll back as a unit.','transactions']
]
for(const l of lessons)if(l.term&&!glossary.some(([term])=>term.toLowerCase()===l.term[0].toLowerCase()))glossary.push([...l.term,l.id])
glossary.sort((a,b)=>a[0].localeCompare(b[0]))
let libraryMode
const searchIndex=lessons.map(l=>[l.title,l.id,l.summary,l.overview,l.mechanism,l.pitfall,l.term?.join(' '),groups[l.group],...l.options.flatMap((_,i)=>l.steps(i).map(s=>[s.name,s.headline,s.body,s.detail,s.code].join(' ')))].join(' ').toLowerCase())
function results(){
  const q=$('#query').value.trim().toLowerCase()
  let items
  if(libraryMode==='glossary')items=glossary.filter(([term,meaning])=>(term+' '+meaning).toLowerCase().includes(q)).map(([term,meaning,id])=>[term,meaning,id,'book-open'])
  else items=lessons.filter((l,i)=>(libraryMode!=='saved'||saved.has(l.id))&&searchIndex[i].includes(q)).sort((a,b)=>Number(b.title.toLowerCase().includes(q))-Number(a.title.toLowerCase().includes(q))).map(l=>[l.title,groups[l.group],l.id,l.icon])
  $('#results').innerHTML=items.map(([label,sub,id,icon])=>'<a href="#'+id+'">'+ico(icon)+'<div>'+esc(label)+'<small>'+esc(sub)+'</small></div>'+ico('chevron-right')+'</a>').join('')||'<p class="empty">'+(libraryMode==='saved'&&!saved.size?'Use the bookmark beside a topic title to save it here.':'No matches. Try another term.')+'</p>'
}
function menu(open){
  document.body.classList.toggle('menuOpen',open)
  $('#scrim').hidden=!open
  $('main').inert=open
  $('header').inert=open
  if(open){stop();$('#dismiss').focus()}
  else $('#menu').focus({preventScroll:true})
}
$('#menu').onclick=()=>menu(true)
$('#dismiss').onclick=$('#scrim').onclick=()=>menu(false)
matchMedia('(max-width:1050px)').addEventListener('change',()=>{if(document.body.classList.contains('menuOpen'))menu(false)})
function library(mode){
  stop()
  if(document.body.classList.contains('menuOpen'))menu(false)
  libraryMode=mode
  $('#modalTitle').textContent={search:'Search topics',saved:'Saved topics',glossary:'Glossary'}[mode]
  $('#query').placeholder=mode==='glossary'?'Find a term...':'Search topics...'
  $('#query').value=''
  results()
  if(!modal.open)modal.showModal()
  $('#query').focus()
}
all('[data-library]').forEach(btn=>btn.onclick=()=>library(btn.dataset.library))
$('#close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal){
  const b=modal.getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()
}}
$('#query').oninput=results
$('#query').onkeydown=e=>{
  if(e.key==='Enter')$('#results a')?.click()
  if(e.key==='ArrowDown'){e.preventDefault();$('#results a')?.focus()}
}
$('#results').onkeydown=e=>{
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault()
    const next=e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling||$('#query')
    next?.focus()
  }
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]')
  if(!a)return
  if(modal.open)modal.close()
  if(document.body.classList.contains('menuOpen'))menu(false)
  if(a.hash==='#'+topic.id)window.scrollTo(0,0)
})
$('[data-explore]').onclick=()=>{if(route)location.hash=lastTopic;else if(matchMedia('(max-width:1050px)').matches)menu(true);else window.scrollTo(0,0)}
all('[data-route]').forEach(btn=>btn.onclick=()=>{
  if(document.body.classList.contains('menuOpen'))menu(false)
  if(route===btn.dataset.route)window.scrollTo(0,0)
  else location.hash=btn.dataset.route
})
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!expanded){e.preventDefault();library('search');return}
  if(modal.open)return
  if(e.key==='Escape'){
    if(!tooltip.hidden)hideHint()
    else if(expanded)fullscreen()
    else if(document.body.classList.contains('menuOpen'))menu(false)
    return
  }
  if(route||e.altKey||e.metaKey||e.ctrlKey||e.target.matches('input,select,textarea')||document.body.classList.contains('menuOpen'))return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();stop();move(step+(e.key==='ArrowRight'?1:-1))
  }
  if(e.key===' '&&e.target===document.body){e.preventDefault();play()}
})
if(/Mac|iPhone|iPad/.test(navigator.platform))$('kbd').textContent='⌘ K'
$('#glints').innerHTML=[[8,23],[21,50],[37,20],[45,32],[57,55],[68,18],[83,43],[95,29],[37,75],[61,77]].map(([x,y],i)=>'<b style="left:'+x+'%;top:'+y+'%;animation-delay:-'+i*.61+'s"></b>').join('')
window.addEventListener('hashchange',openTopic)
navigation()
theme()
openTopic()
new ResizeObserver(layout).observe(scene)
