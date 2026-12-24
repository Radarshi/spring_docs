import {landscape,drawSprite} from './world.js'
import {labs,stages} from './experiments.js'
const settings=new Map()
const defaults=lab=>Object.fromEntries(lab.fields.map(([key,,,value])=>[key,structuredClone(value)]))

export function startLab(host,param,{ico,esc,night,save,readSet,lessons,highlight,notice}){
  const lab=labs.find(l=>l.id===param)||labs[0]
  const topic=lessons.find(l=>l.id===lab.topic)
  const badges=readSet('quests')
  const $=s=>host.querySelector(s),all=s=>Array.from(host.querySelectorAll(s))
  let config=settings.get(lab.id)||defaults(lab)
  let result,selected=-1,anim
  document.title=lab.name+' · SpringScope Playground'
  host.innerHTML='<div class="headline labHeadline"><h1>Playground</h1><div class="stars"><canvas aria-hidden="true"></canvas><strong></strong></div></div>'+
    '<p class="lede">Change a setting to rerun the simulation. Earn a star by solving each challenge.</p>'+
    '<div class="labPicker" aria-label="Experiments">'+labs.map(l=>'<a href="#playground/'+l.id+'" data-lab="'+l.id+'" aria-current="'+(lab===l?'page':'false')+'">'+ico(l.icon)+l.label+'</a>').join('')+'</div>'+
    '<div class="quest"><canvas aria-hidden="true"></canvas><div><b></b><p>'+esc(lab.goal)+'</p><p id="hint" hidden>'+esc(lab.hint)+'</p></div><button aria-expanded="false" aria-controls="hint">'+ico('lightbulb')+'Hint</button></div>'+
    '<section class="workbench"><div class="controls"><div class="modalTop"><h2>'+esc(lab.name)+'</h2><button class="icon" id="restartLab" title="Reset experiment" aria-label="Reset experiment">'+ico('rotate-ccw')+'</button></div><div id="knobs"></div></div>'+
    '<div class="labRight"><div class="labWorld"><canvas id="labSky" aria-hidden="true"></canvas><div class="railLine"></div><i id="spark"></i>'+
    lab.art.map((art,i)=>'<button class="station" style="--pos:'+(17+i*33)+'%"><canvas aria-hidden="true"></canvas><span></span></button>').join('')+
    '<button id="rerun" title="Replay the three steps">'+ico('play')+'Replay</button></div><div class="explanation" aria-live="polite"><strong></strong><p></p></div></div></section>'+
    '<div class="labNotes"><div><h2>Execution trace</h2><div class="codeBox"><div id="traceTitle"></div><pre id="labTrace" tabindex="0"></pre></div></div>'+
    '<div><h2>Example code</h2><div class="codeBox"><div>Java excerpt<button id="copyLab">'+ico('copy')+'Copy</button></div><pre tabindex="0" id="labCode"></pre></div></div></div>'+
    '<footer><a href="#'+lab.topic+'">'+ico('book-open')+'Study '+esc(topic?.title||lab.name)+'</a><a href="#playground/'+labs[(labs.indexOf(lab)+1)%labs.length].id+'">Next experiment '+ico('flask-conical')+'</a></footer>'
  drawSprite($('.stars canvas'),'star',0,0,true)
  drawSprite($('.quest canvas'),'pip',0,0,true)
  const sky=$('#labSky')
  const redraw=()=>landscape(sky,night(),lab.season)
  const observer=new ResizeObserver(redraw)
  observer.observe(sky)
  window.addEventListener('scope-theme',redraw)
  $('.quest button').onclick=e=>{
    const hint=$('#hint')
    hint.hidden=!hint.hidden
    e.currentTarget.setAttribute('aria-expanded',!hint.hidden)
    e.currentTarget.innerHTML=ico('lightbulb')+(hint.hidden?'Hint':'Hide')
  }
  const nodes=all('.station')
  nodes.forEach((b,i)=>{
    drawSprite(b.querySelector('canvas'),lab.art[i],i,lab.season)
    b.onclick=()=>{cancel();inspect(i)}
  })
  function inspect(i){
    nodes.forEach((n,j)=>n.setAttribute('aria-pressed',j===i))
    $('.explanation strong').textContent=['Input','Execution','Result'][i]+' · '+result.labels[i]
    $('.explanation p').textContent=result.logs[i]
  }
  function cancel(){
    clearInterval(anim)
    $('#spark').getAnimations().forEach(a=>a.cancel())
    $('#rerun').innerHTML=ico('play')+'Replay'
    anim=null
  }
  function fly(ms){
    if(!matchMedia('(prefers-reduced-motion:reduce)').matches)$('#spark').animate([{left:'17%',opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.88},{left:'83%',opacity:0}],{duration:ms,easing:'ease-in-out'})
  }
  $('#rerun').onclick=()=>{
    if(anim){cancel();return}
    inspect(0)
    fly(4600)
    let i=0
    $('#rerun').innerHTML=ico('pause')+'Stop'
    anim=setInterval(()=>{
      inspect(++i)
      if(i===2)cancel()
    },2300)
  }
  $('#copyLab').onclick=async()=>{
    try{await navigator.clipboard.writeText(result.code);notice('Example copied')}
    catch{getSelection().selectAllChildren($('#labCode'));notice('Code selected. Use your copy command.')}
  }
  function update(motion=true){
    cancel()
    result=lab.evaluate(config)
    settings.set(lab.id,config)
    nodes.forEach((b,i)=>{
      b.querySelector('span').textContent=result.labels[i]
      b.setAttribute('aria-label',result.labels[i]+' · '+['input','execution','result'][i])
    })
    $('#labTrace').textContent=result.trace
    $('#labCode').innerHTML=highlight(result.code)
    $('#traceTitle').textContent=result.format
    inspect(2)
    if(motion)fly(790)
    if(result.win&&!badges.has(lab.id)){
      badges.add(lab.id)
      save('quests',JSON.stringify([...badges]))
      notice('Star earned for '+lab.name+'!')
      if(!matchMedia('(prefers-reduced-motion:reduce)').matches)for(let i=0;i<19;i++){
        const s=document.createElement('b')
        s.className='burst'
        s.style.background=['#ffb03f','#fff496','#88fbd5','#fcace5'][i%4]
        $('.labWorld').append(s)
        s.animate([{transform:'translate(0,0)'},{transform:'translate('+(Math.cos(i)*200)+'px,'+Math.sin(i)*179+'px) rotate(220deg)',opacity:0}],{duration:1200,easing:'ease-out'}).onfinish=()=>s.remove()
      }
    }
    $('.quest b').textContent=result.win?'Challenge solved':badges.has(lab.id)?'Star collected · Try again':'Star challenge'
    $('.quest').classList.toggle('solved',result.win)
    $('.stars strong').textContent=labs.filter(l=>badges.has(l.id)).length+' / '+labs.length+' stars'
    all('.labPicker a').forEach(a=>a.classList.toggle('earned',badges.has(a.dataset.lab)))
  }
  function controls(){
    const root=$('#knobs')
    root.replaceChildren()
    for(const [key,title,choices,,dep,value] of lab.fields){
      if(dep&&config[dep]!==value)continue
      const wrap=document.createElement('fieldset')
      wrap.innerHTML='<legend>'+esc(title)+'</legend>'
      root.append(wrap)
      if(choices==='text'){
        const input=document.createElement('input')
        input.type='text'
        input.maxLength=110
        input.setAttribute('aria-label',title)
        input.value=config[key]
        input.oninput=()=>{config[key]=input.value;update()}
        wrap.append(input)
        const presets=document.createElement('div')
        presets.className='presets'
        for(const phrase of ['Shipping time','Gift refund','Printed books']){
          const p=document.createElement('button')
          p.textContent=phrase
          p.onclick=()=>{input.value=config[key]=phrase;update()}
          presets.append(p)
        }
        wrap.append(presets)
      }else if(choices!=='order'&&typeof choices[0]==='number'){
        const [min,max,step]=choices
        const output=document.createElement('output')
        const input=document.createElement('input')
        input.type='range'
        input.setAttribute('aria-label',title)
        Object.assign(input,{min,max,step,value:config[key]})
        output.textContent=input.value
        wrap.querySelector('legend').append(output)
        wrap.append(input)
        input.oninput=()=>{config[key]=Number(input.value);output.textContent=input.value;update()}
      }else{
        const options=document.createElement('div')
        const order=choices==='order'
        options.className=order?'sequence':'segments'
        const values=order?config[key].map(x=>stages[x]):choices
        values.forEach((option,i)=>{
          const b=document.createElement('button')
          b.setAttribute('aria-pressed',order?i===selected:config[key]===option)
          b.textContent=order?(i+1)+' · '+option:option
          b.onclick=()=>{
            let run=true
            if(order){
              if(selected===-1){selected=i;run=false}
              else{
                const a=config[key]
                ;[a[selected],a[i]]=[a[i],a[selected]]
                selected=-1
              }
            }else config[key]=option
            const idx=all('#knobs fieldset').indexOf(wrap)
            controls()
            all('#knobs fieldset')[idx]?.querySelectorAll('button')[i]?.focus({preventScroll:true})
            if(run)update()
          }
          options.append(b)
        })
        wrap.append(options)
      }
    }
  }
  $('#restartLab').onclick=()=>{selected=-1;config=defaults(lab);controls();update()}
  controls()
  update(false)
  return ()=>{cancel();observer.disconnect();window.removeEventListener('scope-theme',redraw)}
}
