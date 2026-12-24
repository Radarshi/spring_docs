// Handwritten module notes accompany the generated API name index.
export const modules={
  core:['Core utilities','Read a classpath resource, inspect generic types with ResolvableType or convert a property through ConversionService. These foundation APIs also support Spring’s environment and annotation processing.'],
  beans:['Bean factory','BeanDefinition describes a recipe. BeanFactory resolves that recipe to an object, handles dependency relationships and supports extension through post-processors.'],
  context:['Application context','ApplicationContext combines bean creation with resources, events and message resolution. Register a listener here to react to a catalog refresh.'],
  expression:['Expression language','Parse SpEL expressions to read properties, compare values or select items from an object graph. Give evaluation only the capabilities your expression needs.'],
  aop:['Method interception','A pointcut selects calls and advice runs around the target. ProxyFactory can wrap a service to record timing without mixing that code into the service.'],
  aspects:['AspectJ aspects','AspectJ weaving can apply behavior to join points that proxy calls cannot reach. Merely adding the JAR does not configure weaving.'],
  'context-indexer':['Component index','CandidateComponentsIndexer is an annotation processor for build-time component metadata. Check the API deprecation notes before using this in a new build.'],
  'context-support':['Integration helpers','Connect higher-level providers to Spring services, for example by using a Caffeine-backed cache manager or sending a message with JavaMailSender.'],
  'core-test':['Core test support','Use compilation and tooling helpers to test generated code, resources and diagnostics. For a controller test, look in spring-test instead.'],
  instrument:['Instrumentation','The instrumentation agent exposes JVM instrumentation for tasks such as load-time weaving. A regular proxied service does not require an agent.'],
  jdbc:['Relational access','JdbcTemplate and JdbcClient handle JDBC resource management and translate failures. Supply parameterized SQL and a row mapper for a book lookup.'],
  jms:['Jakarta Messaging','Use JmsTemplate to send a message to a broker and a listener container to receive it. Choose acknowledgment and transaction behavior deliberately.'],
  messaging:['Messages and channels','A Message carries headers with a payload. A MessageChannel decouples the producer from a receiver, for example when delivering an inventory event.'],
  orm:['Object mapping','Connect a JPA EntityManagerFactory and transaction manager to the application context. An ORM provider still performs entity mapping and persistence.'],
  oxm:['Object and XML mapping','Marshaller and Unmarshaller define a boundary between objects and XML. A supplier feed can use a JAXB adapter behind that boundary.'],
  r2dbc:['Reactive database access','DatabaseClient builds nonblocking operations over an R2DBC connection factory. Consume results as a reactive stream with a compatible driver.'],
  test:['Application tests','TestContext manages reusable test contexts. MockMvc exercises MVC dispatch without a live HTTP server, and WebTestClient supports reactive endpoint tests.'],
  tx:['Transactions','PlatformTransactionManager and TransactionTemplate coordinate imperative work. ReactiveTransactionManager handles reactive boundaries propagated through the subscriber context.'],
  web:['Web infrastructure','Shared HTTP types, message converters, binding annotations and HTTP clients live here. RestClient can call a catalog endpoint and decode the response.'],
  webflux:['Reactive web','A reactive dispatcher or functional router matches requests and writes asynchronous responses. Keep blocking database or file access off event-loop threads.'],
  webmvc:['Servlet MVC','DispatcherServlet coordinates handler selection, invocation and response handling. A handler mapping connects a route such as /api/books to its controller.'],
  websocket:['WebSocket and STOMP','Keep a bidirectional connection for live inventory changes. STOMP adds destinations and subscriptions above the transport.']
}
const projects=[
 ['spring-framework','Spring Framework','Build an application around a managed object graph. Explore its modules and Java packages here.'],
 ['spring-boot','Spring Boot','Start a standalone server with conditional defaults and external configuration.'],
 ['spring-data','Spring Data','Express book lookups through repositories backed by a particular data store.'],
 ['spring-cloud','Spring Cloud','Route requests through a gateway and connect services using discovery and configuration clients.'],
 ['spring-ai','Spring AI','Connect chat models, vector search and tool callbacks to an application.'],
 ['spring-security','Spring Security','Authenticate a caller and authorize the operations they can perform.'],
 ['spring-grpc','Spring gRPC','Define a typed service contract with Protocol Buffers and call it through generated stubs.'],
 ['spring-graphql','Spring for GraphQL','Resolve fields in a schema, for example a book and its recommended titles.'],
 ['spring-session','Spring Session','Keep session data in a shared store so requests can reach different instances.'],
 ['spring-integration','Spring Integration','Connect adapters, message channels and routers to process external files or events.'],
 ['spring-hateoas','Spring HATEOAS','Publish links for the actions available on a given order resource.'],
 ['spring-modulith','Spring Modulith','Check module boundaries in a single Boot application and test domain modules in isolation.'],
 ['spring-restdocs','Spring REST Docs','Turn tested HTTP exchanges into documentation snippets for a public API.'],
 ['spring-batch','Spring Batch','Split a large catalog import into restartable jobs and chunk-oriented steps.'],
 ['spring-amqp','Spring AMQP','Publish inventory messages to exchanges and consume queues through listener containers.'],
 ['spring-kafka','Spring for Apache Kafka','Publish records to a partitioned log and process them with consumer groups.'],
 ['spring-ldap','Spring LDAP','Read staff records from a directory using Spring-style template operations.'],
 ['spring-shell','Spring Shell','Build an interactive command line for catalog maintenance.'],
 ['spring-webflow','Spring Web Flow','Represent a multi-screen user journey with states and explicit transitions.'],
 ['spring-ws','Spring Web Services','Implement a contract-first SOAP integration for a legacy distributor.'],
 ['reactor','Project Reactor','Compose asynchronous work with Mono and Flux and manage demand between publishers and subscribers.'],
 ['micrometer','Micrometer','Instrument service latency and export measurements through a monitoring registry.']
]
export function showIndex(host,param,{ico,esc}) {
  let disposed=false,mode=param==='projects'?'projects':'modules',scope='all',page=0
  const size=18
  host.innerHTML='<div class="crumbs"><span>'+ico('library')+'Reference</span></div><div class="headline"><h1>Package explorer</h1></div><p class="lede">Loading the local Spring API index…</p>'
  import('./packages.js').then(({default:data})=>{
    if(disposed)return
    const all=data.packages
    const typeCount=all.reduce((sum,p)=>sum+p[2].length,0)
    const subtitle=host.querySelector('.lede')
    subtitle.textContent='Spring Framework '+data.version+' · '+data.modules.length+' modules · '+all.length+' public API packages · '+typeCount.toLocaleString('en-US')+' types'
    subtitle.insertAdjacentHTML('afterend','<div class="tabs refTabs"><button data-mode="modules">'+ico('boxes')+'Modules</button><button data-mode="packages">'+ico('book-open')+'Packages</button><button data-mode="projects">'+ico('layers')+'Spring projects</button></div><div class="refTools"><label class="field">'+ico('search')+'<input type="search" aria-label="Search the API index"></label><div class="selectWrap modulePick"><select aria-label="Filter by module"><option value="all">All modules</option>'+data.modules.map(m=>'<option>'+m+'</option>').join('')+'</select><span></span>'+ico('chevron-down')+'</div></div><div id="counts" role="status"></div><div id="catalog"></div><div class="pager"></div><footer><a href="'+data.root+'index.html" target="_blank" rel="noopener">'+ico('external-link')+'Spring Javadoc</a><a href="https://spring.io/projects/" target="_blank" rel="noopener">'+ico('external-link')+'Spring projects</a></footer>')
    const $=s=>host.querySelector(s),input=$('input'),select=$('select'),list=$('#catalog')
    function render(){
      host.querySelectorAll('[data-mode]').forEach(b=>{
        b.classList.toggle('selected',b.dataset.mode===mode)
        b.setAttribute('aria-pressed',b.dataset.mode===mode)
      })
      input.placeholder=mode==='projects'?'Search projects and use cases...':'Search modules, packages or types like BeanFactory...'
      $('.modulePick').hidden=mode!=='packages'
      $('.modulePick span').textContent=scope==='all'?'All modules':scope
      select.value=scope
      const query=input.value.trim().toLowerCase()
      const matches=name=>name.toLowerCase().includes(query)
      const found=all.filter(([name,owners,types])=>(scope==='all'||owners.includes(scope))&&(matches(name)||matches(owners.join(' '))||types.some(matches)))
      $('.pager').replaceChildren()
      list.className=mode==='packages'?'packageList':'referenceGrid'
      if(mode==='modules'){
        const names=data.modules.filter(m=>matches(m+' '+modules[m.slice(7)].join(' '))||found.some(p=>p[1].includes(m)))
        $('#counts').textContent=names.length+' modules · Choose a module to inspect its packages.'
        list.innerHTML=names.map(m=>{
          const [title,body]=modules[m.slice(7)]
          const subset=found.filter(p=>p[1].includes(m))
          const num=all.filter(p=>p[1].includes(m)).length
          return '<section><code>'+m+'</code><h3>'+title+'</h3><p>'+body+'</p><button data-module="'+m+'">'+ico('box')+'Browse '+(subset.length||num)+' package'+((subset.length||num)===1?'':'s')+'</button></section>'
        }).join('')
        list.querySelectorAll('button').forEach(b=>b.onclick=()=>{
          mode='packages'
          scope=b.dataset.module
          if(!found.some(p=>p[1].includes(scope)))input.value=''
          page=0
          render()
          window.scrollTo(0,0)
        })
      }else if(mode==='projects'){
        const examples=projects.filter(p=>matches(p.join(' ')))
        $('#counts').textContent=examples.length+' projects in the Spring ecosystem. Each project has its own modules and release cycle.'
        list.innerHTML=examples.map(([slug,title,body])=>'<section><h3>'+title+'</h3><p>'+body+'</p><a target="_blank" rel="noopener" href="https://spring.io/projects/'+slug+'/">'+ico('external-link')+'Project guide</a></section>').join('')
      }else{
        const pages=Math.ceil(found.length/size)
        $('#counts').textContent=found.length+' matching packages'+(pages?' · Page '+(page+1)+' of '+pages:'')
        list.innerHTML=found.slice(page*size,page*size+size).map(([pkg,owners,types],i)=>{
          const base=data.root+pkg.replaceAll('.','/')+'/'
          const highlighted=types.filter(t=>matches(t)||matches(pkg+'.'+t))
          const visible=query&&highlighted.length?highlighted:types
          return '<details '+(query&&found.length<=3&&i===0?'open':'')+'><summary><span><b>'+pkg+'</b><small>'+owners.join(', ')+' · '+types.length+' types</small></span>'+ico('chevron-down')+'</summary><a href="'+base+'package-summary.html" target="_blank" rel="noopener">'+ico('external-link')+'Package documentation</a><div class="types">'+visible.map(t=>'<a target="_blank" rel="noopener" href="'+base+t+'.html">'+esc(t)+'</a>').join('')+'</div></details>'
        }).join('')
        if(pages>1){
          $('.pager').innerHTML='<button class="secondary" '+(!page?'disabled':'')+'>Previous page</button><span>'+(page+1)+' / '+pages+'</span><button class="secondary" '+(page===pages-1?'disabled':'')+'>Next page</button>'
          $('.pager').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{page+=i?1:-1;render();window.scrollTo(0,0)})
        }
      }
      if(!list.children.length)list.innerHTML='<p class="empty">No matches. Try a shorter name or clear the filters.</p>'
    }
    input.oninput=()=>{page=0;render()}
    select.onchange=()=>{scope=select.value;page=0;render()}
    host.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{
      if(b.dataset.mode==='projects'||mode==='projects')input.value=''
      mode=b.dataset.mode
      scope='all'
      page=0
      render()
    })
    render()
  }).catch(()=>{if(!disposed)host.querySelector('.lede').textContent='The index could not load. Reload this page to try again.'})
  return ()=>{disposed=true}
}
