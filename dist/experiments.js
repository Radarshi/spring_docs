// Deterministic teaching models. Each evaluation is independent of preceding runs.
const stages=['Client','Controller','Service','Repository','Database']
const money=cents=>'$'+(cents/100).toFixed(2)
const passages=[
  ['Returns','Return a printed book within 30 days with a receipt.'],
  ['Delivery','Standard shipping takes three days. Express delivery takes one day.'],
  ['Gift cards','A gift card can pay for a printed book or a digital edition.'],
  ['Refunds','A gift refund goes to a gift card within five days.']
]
// Small hand-built features let readers inspect the retrieval calculation.
const terms=[/\b(return|returns|refund|refunds|exchange)\b/i,/\b(gift|card|cards)\b/i,/\b(delivery|deliver|ship|shipping|express)\b/i,/\b(days?|when|time|long)\b/i,/\b(book|books|printed|paperback)\b/i,/\b(receipt|proof)\b/i,/\b(digital|ebook)\b/i]
const vector=text=>terms.map(re=>Number(re.test(text)))
const cosine=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0)/(Math.hypot(...a)*Math.hypot(...b)||1)
export const labs=[
{
 id:'fetch',label:'Query lab',name:'From REST to SQL',icon:'database',topic:'hibernate-fetch',season:0,
 goal:'Return 12 authors and their books in exactly four queries.',hint:'The first query loads the authors. Use batches of four collections for the next three.',
 art:['monitor','book','db'],
 fields:[['count','Authors',[1,24,1],6],['plan','Fetch plan',['Lazy','Batch','Join fetch'],'Lazy'],['batch','Batch size',[2,12,1],4,'plan','Batch']],
 evaluate({count,plan,batch}){
  const join=plan==='Join fetch',batched=plan==='Batch'
  const sizes=Array.from({length:count},(_,i)=>1+(i%3))
  const books=sizes.reduce((a,b)=>a+b,0)
  const group=batched?batch:1
  const extra=join?0:Math.ceil(count/group)
  const queries=1+extra,rows=books+(join?0:count)
  const jpql='select a from Author a'+(join?' left join fetch a.books':'')+' order by a.id'
  const sql=[join?'SELECT a.*, b.* FROM author a LEFT JOIN book b ON a.id = b.author_id ORDER BY a.id':'SELECT a.* FROM author a ORDER BY a.id']
  for(let i=0;i<extra;i++){
    const ids=sizes.slice(i*group,(i+1)*group).map((_,j)=>1+i*group+j)
    sql.push('SELECT * FROM book WHERE author_id '+(batched?'IN ('+ids.join(', ')+')':'= '+ids[0]))
  }
  return {labels:[count+' authors',plan,queries+' SQL'],win:count===12&&queries===4,
    logs:['GET /api/authors returns authors with their books. The sample database contains '+count+' authors with one to three books each.',
      'Inside a read-only service transaction, JPA loads the roots. '+(join?'Hibernate hydrates both sides of the association from one joined result.':batched?'Mapping the DTOs accesses every lazy collection. This model assumes full batches of up to '+batch+' pending collections.':'Touching each lazy collection while building DTOs adds one select per author.'),
      queries+' statements read '+rows+' rows and produce '+count+' author DTOs containing '+books+' books. '+(join?'Parent data repeats across joined rows. Avoid paginating a collection fetch join directly.':'This cold-context model assumes no cached data. Actual grouping depends on access order and provider configuration.')],
    code:(batched?'// On Author.books, with @OneToMany(mappedBy = "author")\n@BatchSize(size = '+batch+')\nprivate List<Book> books;\n\n':'')+'// Repository method\n@Query("'+jpql+'")\nList<Author> loadAuthors();\n\n// Inside the transactional service\nreturn repo.loadAuthors().stream()\n    .map(a -> new AuthorView(a.getId(),\n        a.getBooks().stream().map(Book::getTitle).toList()))\n    .toList();',
    trace:sql.join(';\n')+';',format:'Illustrative SQL'}
 }
},
{
 id:'beans',label:'Beans',name:'Bean workshop',icon:'sprout',topic:'injection',season:1,
 art:['chest','gears','sprout'],goal:'Wire RemoteCatalog while both catalogs exist and LocalCatalog is primary.',hint:'A qualifier can narrow the candidate set before primary selection.',
 fields:[['beans','Registered catalogs',['Local','Remote','Both'],'Both'],['primary','Primary bean',['None','Local','Remote'],'None'],['qualifier','Constructor qualifier',['None','Local','Remote'],'None']],
 evaluate({beans,primary,qualifier}){
   const available=beans==='Both'?['Local','Remote']:[beans]
   const candidates=available.filter(b=>qualifier==='None'||qualifier===b)
   const selected=candidates.length===1?candidates[0]:candidates.includes(primary)?primary:null
   const result=selected?selected+'Catalog':candidates.length?'Ambiguous':'Missing'
   const cause=selected?'Injected '+result:candidates.length?'NoUniqueBeanDefinitionException':'NoSuchBeanDefinitionException'
   return {labels:[available.length+' bean'+(available.length>1?'s':''),candidates.length+' eligible',result],win:beans==='Both'&&primary==='Local'&&selected==='Remote',
     logs:['Scanning registers '+available.map(b=>b+'Catalog').join(' and ')+'. Each implements Catalog.',
       qualifier==='None'?'No qualifier filters the type matches. A unique primary can break a tie.':'Only beans matching the '+qualifier.toLowerCase()+' qualifier remain eligible, even if a different bean is primary.',
       selected?'Spring resolves the constructor parameter to '+result+'. The consumer can depend on the Catalog interface alone.':'The required constructor dependency is unsatisfied. The root cause is '+cause+'. There is no parameter-name tie-breaker in this example.'],
     code:available.map(b=>'@Component\n@Qualifier("'+b.toLowerCase()+'")\n'+(primary===b?'@Primary\n':'')+'class '+b+'Catalog implements Catalog {}').join('\n\n')+'\n\n@Service\nclass Search {\n    Search('+(qualifier!=='None'?'@Qualifier("'+qualifier.toLowerCase()+'") ':'')+'Catalog catalog) { /* ... */ }\n}',
     trace:'Catalog candidates = ['+candidates.join(', ')+']\n'+cause,format:'Resolution log'}
 }
},
{
 id:'pipeline',label:'API trail',name:'Build a REST endpoint',icon:'route',topic:'rest-binding',season:0,
 art:['envelope','tower','monitor'],goal:'Build the lookup chain and get a 404 for a missing book.',hint:'Start at the client. Map HTTP in the controller before calling the service, repository and database.',
 fields:[['stages','Tap two stops to swap them','order',[0,2,1,4,3]],['id','Book ID',['42','99','abc'],'42']],
 evaluate({stages:order,id}){
   const mismatch=order.findIndex((n,i)=>n!==i)
   const valid=mismatch<0
   const status=!valid?'Incomplete':id==='abc'?'400':id==='99'?'404':'200'
   const body=status==='200'?'{"id":42,"title":"The Secret Garden"}':status==='400'?'{"status":400,"detail":"Use a numeric ID"}':'{"status":404,"detail":"Book not found"}'
   return {labels:['GET /'+id,valid?'Wired':'Stop '+(mismatch+1),valid?'HTTP '+status:'Blocked'],win:status==='404',
     logs:['The browser sends a GET request for book '+id+'. This puzzle uses one conventional layered architecture. Other applications may combine layers.',
       !valid?'The first misplaced component is '+stages[order[mismatch]]+'. This example expects '+stages[mismatch]+' at position '+(mismatch+1)+'. Swap two tiles to fix it.':id==='abc'?'The handler matches the route but conversion to long fails before invocation.':'MVC binds the ID to a long. The service asks its repository to load the book.',
       !valid?'The model stops before sending a request. Spring does not mandate a service layer. This is a design exercise.':id==='42'?'The repository found a book. MVC serializes its view to JSON.':id==='99'?'The lookup returned an empty Optional. The service throws BookNotFound and controller advice maps it to 404.':'The argument binding failure becomes 400. The repository is never called.'],
     code:'@GetMapping("/api/books/{id}")\nBookView get(@PathVariable("id") long id) {\n    return service.get(id);\n}\n\n// The application has exception handlers for\n// BookNotFound and MethodArgumentTypeMismatchException.',
     trace:valid?'GET /api/books/'+id+'\nHTTP/1.1 '+status+'\n'+body:order.map(n=>stages[n]).join(' / '),format:valid?'HTTP excerpt':'Proposed sequence'}
 }
},
{
 id:'checkout',label:'Checkout',name:'Rollback rescue',icon:'repeat-2',topic:'transactions',season:2,art:['book','gears','db'],
 goal:'Reserve three books, simulate a declined payment and leave all five copies available.',hint:'A thrown runtime exception needs to cross the transactional boundary to trigger default rollback.',
 fields:[['qty','Copies to buy',[1,5,1],2],['tx','Shared transaction',['Off','On'],'Off'],['pay','Payment',['Accepted','Declined'],'Accepted'],['error','Failure handling',['Rethrow','Catch'],'Rethrow','pay','Declined']],
 evaluate({qty,tx,pay,error}){
   const fail=pay==='Declined',rollback=tx==='On'&&fail&&error==='Rethrow'
   const left=rollback?5:5-qty
   return {labels:['5 in stock',rollback?'Rollback':tx==='On'?'Commit':'Autocommit',left+' left'],win:qty===3&&rollback,
   logs:['The stock update reserves '+qty+' copies. Both database writes use '+(tx==='On'?'one local transaction.':'separate autocommitted statements.'),
    !fail?'The local payment check passes.':error==='Catch'?'The method swallows a local exception and returns normally. The simulation assumes no rollback-only marker.':'An unchecked exception escapes after the order insert. '+(rollback?'The interceptor applies the default rollback rule.':'The earlier writes already committed.'),
    'Stock is '+left+' and new orders total '+(rollback?0:1)+'. '+(fail&&!rollback?'A failed payment left an order behind. A local DB rollback cannot reverse an external charge.':'The stock and order counts agree with the payment result.')],
   code:(tx==='On'?'@Transactional\n':'')+'public void checkout(long id) {\n    stock.reserve(id, '+qty+');\n    orders.create(id, '+qty+');\n    '+(fail&&error==='Catch'?'try { verifyPayment(); }\n    catch (PaymentDeclined e) { log.warn("Declined"); }':'verifyPayment();')+'\n}',
   trace:(tx==='On'?'BEGIN':'AUTOCOMMIT')+'\nUPDATE stock   '+(5-qty)+' left\nINSERT order   '+qty+' copies\n'+(fail?'PaymentDeclined (runtime)':'Accepted')+'\n'+(rollback?'ROLLBACK':tx==='On'?'COMMIT':'No shared transaction'),format:'Transaction log'}
 }
},
{
 id:'cache',label:'Cache',name:'Cache arcade',topic:'caching',icon:'archive',season:3,art:['monitor','chest','db'],
 goal:'Serve six requests with two database reads and no stale titles.',hint:'Use a long lifetime and evict the book right after the rename. Freshness is checked before each read.',
 fields:[['ttl','Lifetime in seconds',[1,15,1],3],['gap','Seconds between reads',[1,4,1],2],['evict','Evict on rename',['Off','On'],'Off']],
 evaluate({ttl,gap,evict}){
   let time=-Infinity,version=0,reads=0,stale=0,rows=[]
   for(let i=0;i<6;i++){
     const now=i*gap
     if(i===3){rows.push('Title changed'+(evict==='On'?' · evict key 42':''));if(evict==='On')time=-Infinity}
     const hit=now-time<ttl
     const fresh=i<3?1:2
     if(!hit){version=fresh;time=now;reads++}
     if(version!==fresh)stale++
     rows.push(now+'s   '+(hit?'HIT ':'MISS')+'   v'+version+(version!==fresh?'   stale':''))
   }
   return {labels:['6 reads',6-reads+' hits',reads+' SQL'],win:reads===2&&!stale,
   logs:['All six requests target book 42. A successful rename happens just before read four. The cache starts empty.',
     'Expiration is measured from the last write. Hits leave the clock unchanged. The entry expires at age '+ttl+'s. '+(evict==='On'?'The rename explicitly evicts key 42.':'The old entry can survive the rename.'),
     reads+' database lookups, '+(6-reads)+' hits and '+stale+' stale results. '+(stale?'High hit counts can hide stale data.':'Each caller receives the correct version.')],
   code:'// Configure expiry after write in the cache provider: '+ttl+'s\n@Cacheable("books")\npublic BookView get(long id) { return load(id); }\n\n'+(evict==='On'?'@CacheEvict(cacheNames = "books", key = "#p0")\n':'')+'public void rename(long id, String title) {\n    repository.rename(id, title);\n}',
   trace:rows.join('\n'),format:'Key 42 · expiry after write'}
 }
},
{
 id:'pricing',label:'Patterns',name:'Price potion',icon:'puzzle',topic:'strategy',season:6,art:['book','gears','chest'],
 goal:'Sell four $10 books for $35 including wrapping. Apply a member discount only to the books.',hint:'Wrap the discounted quote. Charging for wrapping before applying the discount changes the result.',
 fields:[['n','Books',[1,8,1],3],['policy','Pricing strategy',['Full','Member','Bulk'],'Full'],['wrap','Gift wrap ($3)',['Off','Before','After'],'Off']],
 evaluate({n,policy,wrap}){
   const factor=policy==='Member'?80:policy==='Bulk'&&n>=5?70:100
   const price=n*1000
   const base=price+(wrap==='Before'?300:0)
   const total=base*factor/100+(wrap==='After'?300:0)
   const call='new '+policy+'Price()'
   return {labels:[n+' books',policy,money(total)],win:total===3500&&policy==='Member'&&wrap==='After'&&n===4,
   logs:['Each book costs $10. Member pricing saves 20%. Bulk pricing saves 30% on five or more books. Only one strategy applies.',
   'The strategy receives '+money(base)+' and charges '+factor+'% of that amount. '+(wrap==='Before'?'Wrapping is included in the discounted amount.':'Only the books are discounted.'),
   'The quote totals '+money(total)+'. '+(wrap==='After'?'A decorator adds the fixed fee after the strategy returns.':'A decorator changes the result without editing the underlying pricing strategy.')],
   code:'// Integer cents. Pricing.quote receives quantity and subtotal.\nPricing base = '+call+';\nPricing quote = '+(wrap==='Off'?'base':wrap==='After'?'(n, cents) -> base.quote(n, cents) + 300':'(n, cents) -> base.quote(n, cents + 300)')+';\nint total = quote.quote('+n+', '+price+');',
   trace:'Books         '+money(price)+'\nDiscount     −'+money(base*(100-factor)/100)+'\nGift wrap     '+money(wrap==='Off'?0:300)+'\nTotal         '+money(total),format:'Receipt'}
 }
},
{
 id:'retrieval',label:'Spring AI',name:'Retrieval lab',icon:'wand-sparkles',topic:'rag',season:7,art:['monitor','pip','scroll'],
 goal:'Retrieve only the Refunds passage with top K at 3 and a positive cutoff.',hint:'Try “gift refund days” and raise the cutoff above the runner-up score.',
 fields:[['q','Ask the policy shelf','text','How do I return a book?'],['k','Top K',[1,4,1],2],['threshold','Similarity cutoff',[0,1,.05],.25]],
 evaluate({q,k,threshold}){
   const a=vector(q)
   const scored=passages.map(([title,text])=>({title,text,score:cosine(a,vector(text))})).sort((x,y)=>y.score-x.score)
   const chosen=scored.filter(d=>d.score>0&&d.score>=threshold).slice(0,k)
   return {labels:['Query',k+' max',chosen.length+' found'],win:k===3&&threshold>0&&chosen.length===1&&chosen[0].title==='Refunds',
     logs:['The local model marks seven features in order: returns, gifts, delivery, time, books, receipts and digital. Your vector is ['+a.join(', ')+']. No text goes to an AI service.',
     'Cosine similarity compares directions. The lab drops zero overlap, removes scores below '+threshold.toFixed(2)+' and takes up to '+k+' passages. Production embeddings learn richer representations.',
     chosen.length?'Evidence for a prompt · '+chosen.map(d=>d.text).join(' '):'No supported answer. Lower the cutoff or try “gift refund days”. No model response is invented.'],
   code:'// Spring AI equivalent with your configured embedding model\nvar request = SearchRequest.builder()\n    .query('+JSON.stringify(q)+')\n    .topK('+k+')\n    .similarityThreshold('+threshold.toFixed(2)+')\n    .build();\nvar evidence = vectorStore.similaritySearch(request);',
   trace:scored.map(d=>(chosen.includes(d)?'✓ ':'  ')+d.score.toFixed(3)+'   '+d.title+'\n        '+d.text).join('\n'),format:'Scores · local feature model'}
 }
},
{
 id:'breaker',label:'Services',name:'Circuit rescue',icon:'network',topic:'circuit-breaker',season:8,art:['tower','portal','db'],
 goal:'Block at least two calls during the outage, then recover on a successful probe.',hint:'Set a three-call outage, open after one failure and wait two calls before probing.',
 fields:[['down','Initial failures',[1,8,1],5],['limit','Failures to open',[1,4,1],3],['wait','Calls to skip',[1,4,1],1]],
 evaluate({down,limit,wait}){
   let errors=0,blocked=0,remaining=0,probe=false,recovered=false,bad=0,rows=[],protectedCalls=0
   for(let i=1;i<=8;i++){
     const offline=i<=down
     if(remaining){blocked++;remaining--;if(offline)protectedCalls++;rows.push(i+'   OPEN        skipped');continue}
     const wasProbe=probe
     if(offline){errors++;bad++;if(probe||errors>=limit){probe=true;remaining=wait}}
     else{errors=0;if(probe)recovered=true;probe=false}
     rows.push(i+'   '+(wasProbe?'HALF_OPEN   ':'CLOSED      ')+(offline?'failed':'success')+(remaining?' · opens':''))
   }
   return {labels:['8 calls',blocked+' skipped',probe?'Open':'Closed'],win:protectedCalls>=2&&recovered,
   logs:['A caller attempts one request each second. The downstream service fails for the first '+down+' attempts, then becomes healthy.',
     'This teaching model opens after '+limit+' consecutive failures and skips '+wait+' calls. A single half-open probe can close it or restart the wait. Real policies can use sliding-window failure rates.',
     bad+' failed, '+blocked+' skipped and '+(8-bad-blocked)+' succeeded. '+(recovered?'A probe restored traffic.':probe?'The next successful probe is still pending.':'The threshold was never crossed.')],
   code:'// Pseudocode for this consecutive-failure policy\nif (remaining > 0) { remaining--; return fallback(); }\ntry {\n    var data = catalog.fetch();\n    closeAndReset();\n    return data;\n} catch (CatalogUnavailable ex) {\n    if (probing || ++errors >= '+limit+') openForCalls('+wait+');\n    return fallback();\n}',
   trace:rows.join('\n'),format:'Attempt · state at entry · result'}
 }
}]
export {stages}
