// Additional background, internals, diagnostic advice and an exercise for each original lesson.
export const guides = {
  'request-lifecycle':[
    'One HTTP exchange crosses several boundaries. The browser speaks HTTP, the controller translates the request into Java arguments, and a service decides what “find a book” means. The repository hides persistence details from the service. The map follows a conventional layered application built with the servlet stack and Spring Data JPA.',
    'The embedded server hands a request to a chain of filters. Spring MVC’s ~DispatcherServlet~ looks up a handler and delegates invocation to a handler adapter. On the way back, ordinary Java return values travel up the call stack until MVC negotiates a representation and writes the bytes. A controller can also return a status and headers through ~ResponseEntity~.',
    'Two different failures can look like a 404. Check whether MVC mapped a handler before debugging SQL. An unmapped route never reaches the repository, whereas book 99 matches the route and fails the lookup.',
    'Compare books 42 and 99. Start at the database, then follow the return trip. Identify which layer discovers the absence, which one interprets it and which one chooses the status.'
  ],
  filters:[
    'A filter sits at the servlet boundary. It can wrap the request and response, collect timing data or reject a call early. A handler interceptor runs inside Spring MVC after the dispatcher has selected a handler. That extra knowledge lets an interceptor make decisions based on a particular controller or annotation.',
    'With filters A and B and an interceptor C, a synchronous success enters A, then B, then C. After the handler runs, MVC completes C and control unwinds through B and A. An interceptor that returns false stops the remaining handlers. Earlier successful interceptors still get their cleanup callbacks.',
    'Changing response headers in ~postHandle~ can be too late for a REST endpoint. Use a filter before the response is committed or ~ResponseBodyAdvice~ to adjust a body before conversion.',
    'Enable maintenance mode. Find the controller on the new map, then check the outer filter to see why the rejected request still has a duration.'
  ],
  exceptions:[
    'An exception describes what went wrong inside Java. An API also needs a stable contract for clients. A bookstore can define an invalid ID as a 400 and a valid but unknown ID as a 404 while reusing the same controller route.',
    'Exceptions raised while preparing arguments and those raised inside the method can both reach MVC’s resolver chain. An ~@ExceptionHandler~ can translate a specific cause to ~ProblemDetail~. With shared advice the same mapping can apply to multiple controllers. Keep the response machine-readable with a stable type, status and appropriate detail.',
    'A catch-all handler can accidentally turn a client error into a 500. Prefer narrow mappings and add tests for malformed input, missing resources and unexpected failures separately.',
    'Switch from a missing record to an invalid ID. Locate the first point where both paths differ and predict whether a repository call can occur.'
  ],
  injection:[
    'A service that constructs its own catalog fixes the implementation at compile time. Constructor injection turns that choice into an explicit input. The service states the capability it needs, while Spring’s container assembles the graph. A test can use the same constructor with a small in-memory catalog.',
    'Spring finds candidates by type, then considers constraints and tie-breakers such as qualifiers and primary status. A single qualifying bean satisfies a single-valued parameter. A collection parameter can instead ask for all matching beans, and an ~ObjectProvider~ defers lookup until the code asks for a value.',
    'Two constructors that require each other create a cycle that cannot be built directly. Move the shared behavior into a third component or separate the operations. Deferring a dependency only helps when it really can be used later.',
    'Add a second catalog. Read the failure, then use the Bean workshop to try a qualifier and a default candidate. Predict which choice affects other injection points.'
  ],
  lifecycle:[
    'A bean definition is metadata. Its object comes into existence when the container resolves the definition, constructs the class and supplies the configured dependencies. Initialization callbacks are useful when work needs the fully populated object. The instance a client receives can be a proxy around the initialized target.',
    'For a typical singleton, Spring retains the finished instance and registers destruction work. A normal context close lets the index release resources with ~@PreDestroy~. For a prototype, creation still includes injection and initialization, but the caller owns cleanup after handoff.',
    'A call from ~@PostConstruct~ to a method on the same object can bypass the proxy that would normally apply transactions or caching. Defer such work to a separate managed collaborator after startup.',
    'Compare the last two steps for each scope. Decide where you would close a file handle owned by an index and who owns it after the container returns the bean.'
  ],
  scopes:[
    'A scope answers two questions. When does a lookup return the same object, and who manages the end of that object’s useful life? A singleton is shared within a bean definition and container. A prototype is newly constructed at each lookup. A request-scoped object belongs to one HTTP request.',
    'If a singleton constructor takes a prototype directly, dependency resolution occurs once. Calling the singleton twice then uses the same injected reference. Injecting an ~ObjectProvider~ moves resolution to each call. A scoped proxy can similarly resolve its target against an active web scope.',
    'Stateless services make good shared objects. Putting the current shopper in a mutable field of a singleton can mix data between requests. Pass shopper data as input or choose an appropriate shorter lifetime.',
    'Trace two lookups under each scope. Use identity equality to check your prediction, then explain why a new provider lookup and a new method invocation are different events.'
  ],
  aop:[
    'Aspect-oriented programming lets one piece of behavior, such as measuring a method, apply to many business operations. In Spring AOP the entry point is a proxy. A pointcut selects method executions, advice supplies the additional work, and the target performs the business operation.',
    'Around advice controls the rest of the chain through ~proceed()~. Timing belongs in a finally block if failures must also be measured. Interface proxies intercept calls through exposed interfaces, while subclass proxies rely on overridable methods. Both depend on how the caller obtains the reference.',
    'Calling another method on ~this~ stays inside the target. A perfectly valid annotation can therefore appear to have no effect. Look for the point at which the call actually crosses a proxy.',
    'Compare the number of timing entries when calling search directly and when calling it from browse. Keep the query constant so that the only variable is the call path.'
  ],
  startup:[
    'Starting a Boot application involves preparing configuration, creating the appropriate application context and refreshing that context. In this bookstore the classpath selects the servlet web stack. The context discovers configuration and components, starts the web server and gives the application a chance to warm its catalog.',
    'The stages matter for diagnostics. A property binding failure can happen while the graph is being created. A runner can fail after that graph exists and the server port is bound. The ready event is a later milestone, after the startup runners finish.',
    'A successful connection to a port can be misleading during startup. Route traffic according to readiness and decide whether the process should stop or serve a degraded catalog when warmup fails.',
    'Make the runner fail. Compare the two event sequences and find the last event they both publish. Explain why logging only the port would miss this failure.'
  ],
  'auto-configuration':[
    'Boot assembles defaults by evaluating conditional configuration classes. The libraries available at runtime, environment settings and bean definitions already in the context help determine what gets registered. A starter commonly supplies the dependencies that make these conditions relevant.',
    'Our bookstore starter advertises its auto-configuration through the imports file. A class condition checks that the catalog API is present. A bean method condition checks whether an application definition already supplies the type. When both pass, the proposed default becomes an ordinary Spring bean.',
    'A factory method declared with a very general return type can hide important type information during condition evaluation. Expose a useful type, then inspect the conditions report before manually excluding configuration.',
    'Declare a custom catalog. Look at which condition changes its outcome and decide whether the service constructor also needs to change.'
  ],
  profiles:[
    'External configuration lets one artifact run with different settings. Profiles choose which configuration participates. Property precedence resolves collisions between participating sources. Binding then converts the winning text into a value that application code can use.',
    'In this example both files live in the same location. The production file wins over the base file, and an explicit command-line argument wins over both. ~@ConfigurationProperties~ binds a group of related settings to an object and supports validation during startup.',
    'A profile name alone cannot explain every override. Check the config location, the active profile order and environment or command-line sources. Avoid logging the values of unrelated sensitive settings while diagnosing a single property.',
    'Compare the two launches. Calculate how many pages would hold 96 books with the default, production and command-line sizes. The expected counts are eight, four and two.'
  ],
  jpa:[
    'Spring Data repositories express data-access operations as Java interfaces. JPA defines the entity and persistence APIs. A provider implements those APIs and translates operations into database-specific SQL. Keeping these roles separate helps identify where a query problem originates.',
    'A derived method name supplies predicates on domain properties. A declared query can supply a more explicit plan when names get unwieldy. During execution the persistence context tracks managed entity identity. Additional lazy relationships can produce more SQL as they are traversed.',
    'Listing 20 books and then fetching each author separately can produce 21 queries. Inspect SQL counts with a realistic collection size and consider a fetch join, an entity graph or a projection suited to the view.',
    'Change from title to author. Compare the property name, bound value and number of matching rows. Decide why a list is a safer return type for the author search.'
  ],
  transactions:[
    'A transaction groups operations that must succeed or fail together. In our checkout, reserving stock without recording an order would leave the system inconsistent. The service defines the boundary because it knows which writes form one business operation.',
    'An external call enters a transactional proxy. With REQUIRED propagation a new transaction starts here when no existing transaction is active. The transaction manager coordinates the participating resource. On return it attempts commit, while an escaping failure is evaluated against rollback rules. Sending SQL during flush does not make a commit final.',
    'Catching an exception inside the method and returning normally can hide it from the interceptor. Conversely, an inner participant can already have marked a shared transaction rollback-only. Test actual persisted state after completion.',
    'Trigger the payment failure after both writes. Predict the stock and order counts. In the playground, disable the shared transaction and compare the resulting state.'
  ],
  caching:[
    'Caching trades storage and freshness for less repeated work. A service chooses what operation can be reused, a key identifies equivalent calls, and a cache manager locates the cache. The provider controls storage details such as expiration and eviction policies.',
    'When ~@Cacheable~ advice sees a hit it can return directly. On a miss it calls through and may store the result. A write path must keep values current. ~@CacheEvict~ removes an entry, while ~@CachePut~ executes the method and updates an entry from the returned value.',
    'If both locale and book ID change a response, using only the ID as a key can return the wrong title. Include every input that affects the result. When writes are transactional, decide how invalidation relates to successful commit.',
    'Switch between a miss and a hit and count the database reads. Then test repeated requests and expiration in the Cache arcade.'
  ]
}
