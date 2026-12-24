import {playgroundFor} from './catalog.js'
import {drawSprite} from './world.js'

const extra = {
  'request-lifecycle':['Return 201 for a new book','A POST can create a resource. Return its URI in Location so a client can find it again.','@PostMapping("/api/books")\nResponseEntity<BookView> add(@RequestBody NewBook input) {\n    BookView saved = books.create(input);\n    URI uri = URI.create("/api/books/" + saved.id());\n    return ResponseEntity.created(uri).body(saved);\n}'],
  filters:['Target a smaller path','Register the interceptor only for catalog routes. Public previews stay available when the maintenance gate is closed.','registry.addInterceptor(storeHours)\n    .addPathPatterns("/api/books/**")\n    .excludePathPatterns("/api/books/previews/**");'],
  exceptions:['Test the error boundary','Use MockMvc to check the HTTP contract. The malformed input should never reach the lookup.','mvc.perform(get("/api/books/abc"))\n   .andExpect(status().isBadRequest())\n   .andExpect(jsonPath("$.status").value(400));\nverifyNoInteractions(bookService);'],
  injection:['Inject every candidate','Make multiple implementations intentional by asking for a collection. Use @Order if the order of processing is part of the contract.','@Service\nclass CatalogAudit {\n    private final List<Catalog> sources;\n    CatalogAudit(List<Catalog> sources) {\n        this.sources = List.copyOf(sources);\n    }\n}'],
  lifecycle:['Manage a third-party object','If the class belongs to another library, describe its setup and cleanup at the factory method.','@Bean(initMethod = "open", destroyMethod = "close")\nIndexReader reader() {\n    return new IndexReader("books");\n}'],
  scopes:['Follow one HTTP request','A request-scoped reference can resolve a different target for each HTTP request while a singleton keeps the proxy.','@Component\n@RequestScope\nclass RequestTag {\n    private final UUID id = UUID.randomUUID();\n    public UUID value() { return id; }\n}'],
  aop:['Introduce a separate caller','Moving the entry point to a different bean makes the injected SearchService proxy visible on every call.','@Service\nclass BrowseService {\n    private final SearchService search;\n    BrowseService(SearchService search) { this.search = search; }\n    List<Book> browse() { return search.search("garden"); }\n}'],
  startup:['Observe the ready event','Attach this method to a managed bean. If startup fails inside a runner, this listener never observes the ready event.','@EventListener(ApplicationReadyEvent.class)\npublic void onReady() {\n    log.info("Catalog warmup complete");\n}'],
  'auto-configuration':['Give a feature a switch','A property condition lets users disable the catalog without changing its consumers. A missing flag will also match in this example.','@Bean\n@ConditionalOnProperty(prefix = "store", name = "catalog",\n    havingValue = "true", matchIfMissing = true)\nCatalog catalog() { return new LocalCatalog(); }'],
  profiles:['Fail fast on invalid input','With a Jakarta Validation provider present, validate bound settings at startup. A page size of zero should fail before it reaches a request.','@Validated\n@ConfigurationProperties("store")\npublic record StoreSettings(@Min(1) @Max(100) int pageSize) {}'],
  jpa:['Limit a sorted query','Find only the first three matches with the same prefix. The compound sort resolves ties when two editions share a title.','interface Books extends JpaRepository<Book, Long> {\n    List<Book> findTop3ByTitleStartingWithOrderByTitleAscIdAsc(\n        String prefix);\n}'],
  transactions:['Roll back on a checked exception','Add a specific rollback rule when the payment operation throws a checked IOException.','@Transactional(rollbackFor = IOException.class)\npublic void importOrder(long id) throws IOException {\n    stock.reserve(id);\n    orders.loadFromFile(id);\n}'],
  caching:['Use a composite key','The default key generator combines both arguments when a method has multiple parameters. Changing the locale now creates a distinct cache entry.','@Cacheable("localizedBooks")\npublic BookView get(long id, Locale locale) {\n    return catalog.localizedView(id, locale);\n}']
}
export function overview(out,l,v,{ico,rich,esc},swap){
  const key=playgroundFor(l)
  out.innerHTML='<div class="guide"><div><h2>How it works</h2><p>'+rich(l.overview)+'</p><p>'+rich(l.mechanism)+'</p></div>'+
    '<div class="guideTask"><h3>'+ico('flask-conical')+'Try it yourself</h3><p>'+rich(l.task)+'</p><button class="alternative">'+ico('repeat-2')+'Try '+esc(l.options[1-v])+'</button><a href="#playground/'+key+'">Open playground</a></div></div>'+
    '<div class="callout"><h3>'+ico('lightbulb')+'What to watch for</h3><p>'+rich(l.pitfall)+'</p></div>'
  out.querySelector('.alternative').onclick=()=>{
    swap()
    document.querySelector('#simulation').scrollIntoView({block:'center'})
  }
}
export function compare(out,l,v,i,{ico,rich,esc,highlight}){
  const examples=extra[l.id]
  const pair=l.options.map((opt,j)=>{
    const trace=l.steps(j)
    return [opt,trace[Math.min(i,trace.length-1)]]
  })
  const sample=(label,t)=>'<section><h3>'+esc(label)+'</h3><p>'+rich(t.body)+'</p><div class="codeBox"><div>'+esc(t.file)+' · '+esc(t.headline)+'</div><pre tabindex="0">'+highlight(t.code)+'</pre></div></section>'
  const other=pair[1-v][1]
  out.insertAdjacentHTML('beforeend','<p class="codeNote">'+rich(pair[v][1].detail)+'</p><details><summary>'+ico('split')+'Compare scenarios'+ico('chevron-down')+'</summary><div class="pairs">'+pair.map(p=>sample(...p)).join('')+'</div><p>'+rich(l.task)+'</p></details>'+
    (examples?'<details><summary>'+ico('square-code')+esc(examples[0])+ico('chevron-down')+'</summary><p>'+esc(examples[1])+'</p><div class="codeBox"><pre tabindex="0">'+highlight(examples[2])+'</pre></div></details>':''))
}
const puzzles=new Map()
export function practice(out,l,v,trace,{ico,esc,notice}){
  const id=l.id+'-'+v
  const count=trace.length
  if(!puzzles.has(id)){
    const order=trace.map((_,i)=>i)
    for(let i=count-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[order[i],order[j]]=[order[j],order[i]]
    }
    if(order[0]===0)order.push(order.shift())
    puzzles.set(id,{order,correct:0})
  }
  const puzzle=puzzles.get(id)
  const game=document.createElement('div')
  game.className='puzzle'
  out.append(game)
  game.innerHTML='<h2>Rebuild the flow</h2><p>Pick the events in the order they happen for <b>'+esc(l.options[v])+'</b>.</p><div class="choices"></div><div class="score"><strong role="status"></strong><button>'+ico('rotate-ccw')+'Shuffle</button></div>'
  const score=game.querySelector('strong')
  const update=()=>{
    game.querySelectorAll('[data-index]').forEach(b=>{
      const i=Number(b.dataset.index)
      b.disabled=i<puzzle.correct
      b.querySelector('b').textContent=b.disabled?i+1:''
    })
    score.textContent=puzzle.correct===count?'Perfect sequence!':puzzle.correct+' of '+count+' in place'
  }
  for(const i of puzzle.order){
    const b=document.createElement('button')
    b.dataset.index=i
    b.innerHTML='<canvas aria-hidden="true"></canvas><span>'+esc(trace[i].headline)+'</span><b></b>'
    drawSprite(b.querySelector('canvas'),trace[i].art||trace[trace[i].node].art,i,l.group,true)
    b.onclick=()=>{
      if(trace[i].headline===trace[puzzle.correct].headline){
        puzzle.correct++
        update()
        if(puzzle.correct===count)notice('Flow complete!')
      }else{
        score.textContent='Try an earlier event. Look for '+(trace[puzzle.correct].name||trace[trace[puzzle.correct].node].name)+'.'
        if(!matchMedia('(prefers-reduced-motion:reduce)').matches)b.animate([{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'none'}],180)
      }
    }
    game.querySelector('.choices').append(b)
  }
  game.querySelector('.score button').onclick=()=>{puzzles.delete(id);game.remove();practice(out,l,v,trace,{ico,esc,notice})}
  update()
}
