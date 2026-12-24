// The two strings inside a step field correspond to the two selectable scenarios.
const ref = 'https://docs.spring.io/spring-framework/reference/'
export default [
  {
    group: 'Spring Core', id: 'ioc-container', title: 'IoC Container',
    summary: 'Compare a raw BeanFactory with an ApplicationContext by watching one catalog come to life.',
    doc: ref + 'core/beans/beanfactory.html', options: ['ApplicationContext', 'Bare bean factory'],
    overview: 'Inversion of control moves decisions about construction and lifetimes out of the bookstore’s own classes. The container holds definitions that describe what to build. A ~BeanFactory~ can find a definition, resolve dependencies and supply an instance. An ~ApplicationContext~ adds a coordinated startup procedure, application events, message resolution and resource loading.',
    mechanism: 'Watch what happens between registration and the first lookup. A context refresh discovers registered post-processors and normally creates non-lazy singleton beans. A bare ~DefaultListableBeanFactory~ can also create those beans early, but its caller must request that work explicitly. A constructor failure will therefore surface at different points in these two examples.',
    pitfall: 'A raw factory does not automatically install all annotation processors. For ordinary application code, use the context Boot starts and request collaborators through a constructor.',
    task: 'Predict whether the catalog exists before the first lookup. Switch containers and compare the two checks in the middle of each trace.',
    term: ['BeanFactory', 'The Spring interface for obtaining managed objects by name or type.'],
    steps: [
      ['Register','scroll','Describe a catalog without creating it','A definition gives Spring a class and a name. We use an ordinary class with a no-argument constructor so annotation processing cannot affect this comparison.','Both containers understand bean definitions. The default scope here is singleton.',[
        'var ctx = new GenericApplicationContext();\nctx.registerBean("catalog", Catalog.class);',
        'var factory = new DefaultListableBeanFactory();\nfactory.registerBeanDefinition("catalog",\n    new RootBeanDefinition(Catalog.class));'
      ]],
      ['Startup','gears',['Refresh the application context','Leave the factory on demand'],[
        'During ~refresh()~, Spring prepares the context and eagerly creates this singleton. Its constructor runs before the next line.',
        'Registration has finished. We have not called ~preInstantiateSingletons()~, so nothing has requested the catalog yet.'
      ],'A lazy singleton can still be created early if an eager bean needs it. The catalog has no such consumers here.',[
        'ctx.refresh();\nvar registry = ctx.getBeanFactory();',
        'var registry = factory;\n// No eager initialization requested'
      ]],
      ['Registry','chest','Inspect the singleton cache',[
        'The registry holds both a catalog definition and an instance. The first application lookup can reuse it.',
        'The registry holds a definition. No instance is cached, so a lookup must build one.'
      ],'Use ~containsSingleton~ to inspect cached identity without triggering creation. The presence of a bean definition answers a different question.',[
        'registry.containsSingleton("catalog"); // true',
        'registry.containsSingleton("catalog"); // false'
      ]],
      ['Lookup','book',['Retrieve the shared catalog','Construct and cache the catalog'],'A lookup by type resolves the unique catalog. Repeating that lookup on the same container yields the same object.','The common lookup API makes this comparison possible. In a regular service, inject Catalog directly so it never needs to know about the container.',[
        'var a = ctx.getBean(Catalog.class);\nassert a == ctx.getBean(Catalog.class);\nctx.close();',
        'var a = factory.getBean(Catalog.class);\nassert a == factory.getBean(Catalog.class);\nfactory.destroySingletons();'
      ]]
    ],
    quiz: ['Which operation creates the non-lazy singleton early in this context?', ['Reading its definition','Refreshing the context','Calling containsSingleton'],1,'Refresh includes an eager creation phase. Inspecting the registry alone does not construct the catalog.']
  },
  {
    group: 'Spring Core', id: 'component-scan', title: 'Scanning & Java Config',
    summary: 'Register a bookstore service through scanning or declare it in a configuration class.',
    doc: ref + 'core/beans/classpath-scanning.html', options: ['Scan components','Explicit beans'],
    overview: 'Spring needs a way to learn which objects it should manage. Component scanning finds eligible annotated types inside selected packages. A ~@Bean~ method tells the container how to construct an object explicitly. Both approaches end with definitions that can participate in injection, lifecycle callbacks and scopes.',
    mechanism: 'Suppose a pricing service needs a clock. We own the service, so annotating it is convenient. We cannot edit the JDK Clock class, so a factory method chooses the time zone. In the second version we also create the service through a factory, which makes the entire wiring visible in one place.',
    pitfall: 'Avoid registering the same service twice through a broad scan and a factory method. Use one registration route for each intended bean and inspect names when two candidates unexpectedly match.',
    task: 'Find the one dependency created by a factory in both scenarios. Predict whether changing its zone requires editing PricingService.',
    term: ['Component scan', 'A search for eligible component classes in selected packages that adds bean definitions to the registry.'],
    steps: [
      ['Service','book',['Mark the service for discovery','Keep the service annotation-free'],'A single constructor declares the clock. The service does not need a reference to the container.','~@Service~ is a specialized component stereotype. In the explicit version a factory method takes responsibility for construction.',[
        '@Service\nclass PricingService {\n    PricingService(Clock clock) { /* store clock */ }\n}',
        'class PricingService {\n    PricingService(Clock clock) { /* store clock */ }\n}'
      ]],
      ['Config','scroll',['Scan the service package','Define a factory for the service'],[
        '~@ComponentScan~ starts at the package of PricingService. Scanning contributes a definition for the annotated service.',
        'The ~@Bean~ method defines the service. Spring resolves its Clock parameter before calling the method.'
      ],'These examples load only StoreConfig in an isolated annotation-based context. Method parameters work with ~proxyBeanMethods = false~ because the container supplies dependencies directly.',[
        '@Configuration(proxyBeanMethods = false)\n@ComponentScan(basePackageClasses = PricingService.class)\nclass StoreConfig {\n    @Bean Clock clock() { return Clock.systemUTC(); }\n}',
        '@Configuration(proxyBeanMethods = false)\nclass StoreConfig {\n    @Bean Clock clock() { return Clock.systemUTC(); }\n    @Bean PricingService pricing(Clock clock) {\n        return new PricingService(clock);\n    }\n}'
      ]],
      ['Registry','chest','Check the registered name','Refresh builds the service with the UTC clock. Looking it up by type succeeds in both cases, but the default bean names differ.','A conventional component name comes from the class name. A factory method normally lends its own name to its bean. Use explicit names when a name is part of a contract.',[
        'var ctx = new AnnotationConfigApplicationContext(StoreConfig.class);\nctx.getBean("pricingService", PricingService.class);',
        'var ctx = new AnnotationConfigApplicationContext(StoreConfig.class);\nctx.getBean("pricing", PricingService.class);'
      ]]
    ],
    quiz: ['Which approach can register a JDK Clock with a chosen time zone?', ['A @Bean factory method','Scanning the JDK for @Service','Adding @Autowired to a caller alone'],0,'A factory method can call Clock.systemUTC() and register the result without changing the library class.']
  },
  {
    group: 'Spring Core', id: 'spring-resources', title: 'Resource Loading',
    summary: 'Read the same list of featured titles from a packaged resource or an external file.',
    doc: ref + 'core/resources.html', options: ['Bundled in JAR','External file'],
    overview: 'The bookstore promotes a new reading list every month. A packaged list travels with the application, while an external list can change independently. ~ResourceLoader~ resolves a location into a ~Resource~, a handle that exposes how to read content and inspect metadata.',
    mechanism: 'An explicit prefix chooses the lookup strategy. A classpath entry may live inside an archive, while a file URL refers to a filesystem location. Reading through a stream lets the same parser serve both. Separating resolution from parsing also lets a test supply a ByteArrayResource without touching the disk.',
    pitfall: 'A classpath resource may work with ~getFile()~ in an IDE and fail inside a JAR. Use stream access for packaged content and close streams you open.',
    task: 'Switch the location and identify the first step that can stay identical. Decide which deployment needs a rebuilt JAR when the list changes.',
    term: ['ResourceLoader', 'A strategy for resolving a location string into a Spring Resource handle.'],
    steps: [
      ['Location','scroll',['Choose a classpath entry','Choose a file URL'],[
        'The release includes a UTF-8 file under the resources directory. Its runtime path is relative to the classpath root.',
        'Operations supplies a UTF-8 file at a known absolute path on this example Linux host.'
      ],'The chosen location is application configuration. A prefix removes ambiguity about how different contexts resolve an unqualified path.',[
        'String location = "classpath:lists/featured.txt";',
        'String location = "file:/srv/store/featured.txt";'
      ]],
      ['Resolve','portal','Obtain a handle before reading','The injected loader resolves the prefix. Acquiring the handle alone does not prove the content is readable.','A resource description is useful for diagnosing a deployment. Handle a read failure even after a successful existence check because files can change.',[
        'Resource list = loader.getResource(location);\n// ClassPathResource',
        'Resource list = loader.getResource(location);\n// File-backed URL resource'
      ]],
      ['Read','book','Parse the same text in either location','The parser consumes a stream, filters out empty lines and produces the list before closing the reader.','This example expects a small file. For a large import, process records incrementally to limit memory usage.',
        'try (var reader = new BufferedReader(new InputStreamReader(\n        list.getInputStream(), StandardCharsets.UTF_8))) {\n    return reader.lines().filter(s -> !s.isBlank()).toList();\n}']
    ],
    quiz: ['Which operation works across both resources in this example?', ['Assuming both have an OS pathname','Calling getFile() on every entry','Opening an input stream'],2,'A JAR entry can supply bytes even when it has no standalone filesystem path.']
  },
  {
    group: 'Spring Core', id: 'message-source', title: 'Messages & Locales',
    summary: 'Render a pickup notice in the customer’s language and follow the fallback rules.',
    doc: ref + 'core/beans/context-introduction.html', options: ['French translation','Missing translation'],
    overview: 'Internationalization keeps language-specific wording out of business logic. The pickup service supplies a stable key, arguments and a locale. A ~MessageSource~ selects the applicable resource bundle and formats a sentence. Translators can reorder the placeholders to suit another language.',
    mechanism: 'The context looks for a bean named ~messageSource~. This bookstore uses a ResourceBundleMessageSource with base name notices and disables fallback to the host locale. We provide a base English file and a French translation. When a particular key is missing in the localized bundle, the resolution chain can still find it in the base file.',
    pitfall: 'If the code is absent everywhere, the three-argument getMessage overload throws NoSuchMessageException. Choose the overload accepting default text when a graceful fallback is part of the product requirement.',
    task: 'Try French and German with the same pickup code. Identify why the German request still produces an English message.',
    term: ['MessageSource', 'The Spring interface for resolving a message code and arguments for a selected locale.'],
    steps: [
      ['Bundles','book','Define the message catalog','The two files use the same message key and one argument. The bookstore supplies no German translation.','A basename leaves off the locale and file extension. The base bundle provides a shared fallback.',
        '# notices.properties\npickup.ready=Pickup code {0}\n\n# notices_fr.properties\npickup.ready=Code de retrait {0}','Properties'],
      ['Resolve','gears',['Choose the French bundle','Use the base bundle'],[
        'The French locale selects the matching ~notices_fr~ entry.',
        'There is no German bundle. With system-locale fallback disabled the base message supplies the wording.'
      ],'In this example the configured source is registered with the name ~messageSource~. Message resolution also works through the application context.',[
        'source.setBasename("notices");\nsource.setFallbackToSystemLocale(false);\nLocale locale = Locale.FRENCH;',
        'source.setBasename("notices");\nsource.setFallbackToSystemLocale(false);\nLocale locale = Locale.GERMAN;'
      ]],
      ['Display','monitor','Insert the pickup code','The argument occupies placeholder zero. Passing a string preserves leading zeroes in the pickup code.','Use a text identifier for a code. Treating it as a number could introduce locale-specific separators or remove meaningful zeroes.',[
        'ctx.getMessage("pickup.ready", new Object[]{"0042"}, locale);\n// Code de retrait 0042',
        'ctx.getMessage("pickup.ready", new Object[]{"0042"}, locale);\n// Pickup code 0042'
      ]]
    ],
    quiz: ['Why does the German request resolve successfully?', ['The code exists in the base bundle','Spring automatically translates French','The German file is generated at startup'],0,'The base bundle contains pickup.ready and the chosen locale has no more specific match.']
  },
  {
    group: 'Spring Core', id: 'application-events', title: 'Application Events',
    summary: 'Publish a reservation event and compare immediate work with an after-commit listener.',
    doc: ref + 'data-access/transaction/event.html', options: ['Commit reservation','Roll back'],
    overview: 'A publisher can announce a reservation without knowing which components care about it. In a standard application context, the event multicaster invokes ordinary listeners synchronously by default. That timing matters because the publishing method may still fail after announcing the event.',
    mechanism: 'The bookstore wants an immediate attempt counter and a customer notice only for a successful booking. A normal listener increments an in-memory metric now. A transaction-bound listener registers work for a specific phase. Here we use the default ~AFTER_COMMIT~ phase, an active thread-bound transaction and an unchecked failure that triggers rollback.',
    pitfall: 'An in-process event can be lost if the process stops after the database commit. For delivery that must survive a crash, write an outbox entry in the transaction and let a separate publisher retry it.',
    task: 'Predict which counter moves on rollback. Compare the two final steps and explain why a message about an attempted reservation could otherwise reach the customer too early.',
    term: ['Transactional event listener', 'A listener whose invocation depends on the transaction phase associated with publication.'],
    steps: [
      ['Publish','envelope','Publish inside the transaction','A service saves a reservation and publishes its identifier as an immutable record. Here the identifier is allocated before the commit.','Publishing a plain Java object lets Spring dispatch it to typed listeners. This local dispatch does not require a message broker.',
        'record Reserved(long id) {}\n\n// Inside a proxied @Transactional method\nreservations.save(booking);\nevents.publishEvent(new Reserved(booking.id()));'],
      ['Attempt','gears','Count the attempt immediately','An ordinary synchronous listener increments a process-local counter. The transaction-aware listener for the same event waits for the outcome.','The in-memory counter sits outside the database transaction. It records every attempt, including those that later fail.',
        '@EventListener\nvoid count(Reserved event) {\n    attempts.incrementAndGet();\n}'],
      ['Outcome','db',['The reservation commits','The transaction rolls back'],[
        'The service returns normally. The transaction manager commits the new reservation.',
        'A later check fails and the unchecked exception escapes. The transaction manager discards the database change.'
      ],'Returning normally alone cannot guarantee commit. The successful trace assumes no rollback-only marker and a successful database commit.',[
        '// After publication\nreturn booking.id();',
        '// After publication\nthrow new IllegalStateException("Pickup slot unavailable");'
      ]],
      ['Notify','flag',['Send the confirmation','Skip the confirmation'],[
        'Spring invokes the default transaction-bound listener after commit. The attempt counter and confirmation count both increase.',
        'There is no successful commit, so the confirmation listener does not run. The earlier attempt count remains.'
      ],'With no active transaction the listener is skipped by default. An after-commit failure also cannot undo the committed booking.',[
        '@TransactionalEventListener\nvoid confirm(Reserved e) { mail.send(e.id()); }\n// attempts +1, confirmations +1',
        '@TransactionalEventListener\nvoid confirm(Reserved e) { mail.send(e.id()); }\n// attempts +1, confirmations +0'
      ]]
    ],
    quiz: ['What survives a rollback in this trace?', ['The saved reservation','The in-memory attempt count','A successful confirmation'],1,'The counter runs synchronously outside database rollback semantics. The confirmation requires a successful commit.']
  },
  {
    group: 'Spring Core', id: 'spel', title: 'Spring Expressions',
    summary: 'Evaluate a free-shipping rule using Spring Expression Language and a changing cart.',
    doc: ref + 'core/expressions/evaluation.html', options: ['At the threshold','One cent below'],
    overview: 'Spring Expression Language (SpEL) lets a framework evaluate a rule against runtime data. A parser converts text into an expression object. An evaluation context controls how names resolve, and a root object supplies the values. This separation lets the bookstore reuse one parsed rule across many carts.',
    mechanism: 'The shipping policy compares integer cents with a variable named minimum. The bare name ~subtotalCents~ reads a property from the root object. The leading # in ~#minimum~ selects a variable in the evaluation context. Both sides use the same unit, so the boundary is easy to test.',
    pitfall: 'Keep expression text under application control and pass changing values as data. Use a narrowly configured evaluation context and avoid storing customer-specific variables in shared mutable state.',
    task: 'Test exactly 2500 cents and then subtract a cent. Which scenario would change if the expression used a strict greater-than comparison?',
    term: ['SpEL', 'Spring Expression Language, used to evaluate expressions against objects, arguments and named variables.'],
    steps: [
      ['Parse','scroll','Parse the expression once','The parser checks the grammar and builds a reusable ~Expression~. No cart is required at this stage.','Syntax errors fail during parsing. A missing property on the cart is a separate failure that can first appear at evaluation time.',
        'var parser = new SpelExpressionParser();\nExpression free = parser.parseExpression(\n    "subtotalCents >= #minimum");'],
      ['Context','chest','Supply the rule inputs','The read-only context can read the public getter ~getSubtotalCents()~. We assign the threshold separately so it can vary without changing the rule text.','A ~SimpleEvaluationContext~ with read-only data binding exposes a restricted set of expression capabilities. Each evaluation here uses its own context.',[
        'var context = SimpleEvaluationContext.forReadOnlyDataBinding().build();\ncontext.setVariable("minimum", 2500);\nCart cart = new Cart(2500);',
        'var context = SimpleEvaluationContext.forReadOnlyDataBinding().build();\ncontext.setVariable("minimum", 2500);\nCart cart = new Cart(2499);'
      ]],
      ['Decision','flag',['Free shipping applies','Shipping fees apply'],[
        'The two numbers are equal. The inclusive comparison returns true, so the cart qualifies.',
        'The subtotal is one cent short. The same expression returns false without any rounding step.'
      ],'An expression can compute eligibility. The application still decides how to reconcile that result with other shipping rules.',[
        'Boolean eligible = free.getValue(context, cart, Boolean.class);\n// true',
        'Boolean eligible = free.getValue(context, cart, Boolean.class);\n// false'
      ]]
    ],
    quiz: ['What supplies the value of #minimum?', ['The parser','A property on the cart','A named evaluation variable'],2,'The # prefix looks up the variable configured on the evaluation context.']
  },
  {
    group: 'Spring Core', id: 'binding-validation', title: 'Binding & Validation',
    summary: 'Separate the work of reading a quantity from deciding whether it is allowed.',
    doc: ref + 'core/validation/data-binding.html', options: ['Quantity is zero','Quantity is text'],
    overview: 'A form arrives as text. Spring’s binding machinery maps input names to a target and converts values into the required Java types. Validation then checks constraints on the resulting object. Distinguishing the phases helps a checkout form explain exactly what a reader needs to fix.',
    mechanism: 'This example uses ~DataBinder~ directly with a form exposing an Integer quantity through a getter and setter. A registered Bean Validation adapter inspects ~@Min(1)~. The application short-circuits validation when binding already failed. Both categories of errors can be read from the same BindingResult.',
    pitfall: 'Avoid binding a request directly to a persistent order with editable price or approval fields. Use a dedicated form, limit writable properties, and check the binding result before using any values.',
    task: 'Predict which case calls the validator. Compare the field error codes and write a different customer-facing message for each.',
    term: ['BindingResult', 'The result of binding input onto an object, including conversion errors, validation problems and rejected values.'],
    steps: [
      ['Input','envelope','Declare a constrained field','A shopper submits a single form parameter. Zero parses as an integer even though the business requires at least one copy.','Assume OrderForm declares ~@Min(1) private Integer quantity~ and standard JavaBean accessors. This demonstration handles a present value. Add ~@NotNull~ to require one.',[
        'var input = new MutablePropertyValues();\ninput.add("quantity", "0");',
        'var input = new MutablePropertyValues();\ninput.add("quantity", "two");'
      ]],
      ['Bind','gears',['Conversion succeeds','Conversion fails'],[
        'The binder converts the string to an Integer and calls the setter. There is no type mismatch.',
        'The text cannot be converted to an Integer. The binder records a field error and leaves the quantity unset.'
      ],'Here ~validator~ is an initialized ~LocalValidatorFactoryBean~ configured with a Bean Validation provider.',[
        'var binder = new DataBinder(new OrderForm());\nbinder.setAllowedFields("quantity");\nbinder.setValidator(validator);\nbinder.bind(input);\n// quantity = 0',
        'var binder = new DataBinder(new OrderForm());\nbinder.setAllowedFields("quantity");\nbinder.setValidator(validator);\nbinder.bind(input);\n// quantity remains null'
      ]],
      ['Validate','book',['Check the minimum','Report the rejected input'],[
        'Validation runs and rejects zero because the field requires at least one copy. The error code is ~Min~.',
        'Our error guard skips validation. The conversion error ~typeMismatch~ tells the form to request a number.'
      ],'The caller chooses to stop on binding errors in this programmatic example. In MVC, place BindingResult immediately after a validated model attribute to handle its errors in the controller.',[
        'var result = binder.getBindingResult();\nif (!result.hasErrors()) binder.validate();\nresult.getFieldError("quantity").getCode(); // Min',
        'var result = binder.getBindingResult();\nif (!result.hasErrors()) binder.validate();\nresult.getFieldError("quantity").getCode(); // typeMismatch'
      ]]
    ],
    quiz: ['Why does a submitted string of "0" reach validation?', ['Its numeric conversion succeeds','Zero automatically satisfies @Min(1)','Binding ignores numeric fields'],0,'Conversion only needs a legal Integer. The separate minimum constraint rejects the converted value.']
  },
  {
    group: 'Spring Core', id: 'type-conversion', title: 'Type Conversion',
    summary: 'Teach Spring how to turn a shelf code into a domain-specific Java value.',
    doc: ref + 'core/validation/convert.html', options: ['Shelf B12','Invalid shelf 12B'],
    overview: 'A domain type can make invalid combinations harder to pass around. A ~Converter<String, Shelf>~ provides one mapping between two types. The ~ConversionService~ finds the right mapping at runtime, so a caller asks for a Shelf without knowing its parsing rules.',
    mechanism: 'The bookstore accepts a capital letter followed by two digits. We register the converter on a local DefaultConversionService and then try two inputs. Registering it here affects only this service. To reuse that rule for MVC request parameters, register it with MVC’s formatter registry as well.',
    pitfall: 'A positive ~canConvert~ result only says a path exists between the types. Validate the individual value during conversion and keep shared converters stateless.',
    task: 'Check canConvert in both cases. Compare the actual conversion outcome with that capability check.',
    term: ['ConversionService', 'An API that finds and applies a conversion from a source type to the requested target type.'],
    steps: [
      ['Rule','scroll','Define the shelf grammar','A valid code such as ~B12~ becomes a strongly typed record. A malformed code causes an exception at the boundary.','This rule is independent of locale. When parsing dates or amounts for display, a locale-sensitive Formatter may be more appropriate.',
        'record Shelf(String code) {}\nConverter<String, Shelf> toShelf = raw -> {\n    if (!raw.matches("[A-Z][0-9]{2}")) {\n        throw new IllegalArgumentException("Use a code like B12");\n    }\n    return new Shelf(raw);\n};'],
      ['Registry','book','Register the source and target types','Explicit source and target classes let the conversion service register the lambda without inferring its generic types. Both inputs have type String.','A web application can register the same types with a FormatterRegistry in ~WebMvcConfigurer.addFormatters~.',[
        'var service = new DefaultConversionService();\nservice.addConverter(String.class, Shelf.class, toShelf);\nString code = "B12";',
        'var service = new DefaultConversionService();\nservice.addConverter(String.class, Shelf.class, toShelf);\nString code = "12B";'
      ]],
      ['Convert','gears',['Construct the shelf value','Surface a conversion failure'],[
        'The converter accepts the code and returns a Shelf with the original identifier.',
        'Spring wraps the converter’s IllegalArgumentException in a ConversionFailedException. The input must be corrected.'
      ],'Direct conversion throws on failure. A data binder using the same service can turn that failure into a field error.',[
        'service.canConvert(String.class, Shelf.class); // true\nservice.convert(code, Shelf.class); // Shelf[code=B12]',
        'service.canConvert(String.class, Shelf.class); // true\nservice.convert(code, Shelf.class); // ConversionFailedException'
      ]]
    ],
    quiz: ['Where does the string "12B" fail?', ['Converter registration','The type capability check','The converter’s value check'],2,'Both strings have the right source type. Only the converter can examine whether their contents satisfy the shelf grammar.']
  },
  {
    group: 'Framework Modules', id: 'webflux', title: 'Spring WebFlux',
    summary: 'Build a non-blocking lookup that translates a reactive result into an HTTP response.',
    doc: ref + 'web/webflux.html', options: ['Book found','Empty result'],
    overview: 'WebFlux coordinates request processing with reactive publishers. A ~Mono~ can deliver one value, finish empty or signal an error. A ~Flux~ can deliver a sequence of values. The bookstore needs a single book by ID, so its controller returns a Mono carrying a response.',
    mechanism: 'The controller composes operators and returns the publisher. WebFlux manages subscription as part of response handling. A non-blocking driver can wait for I/O without tying up a request thread. For multi-item publishers, demand can signal how many elements the downstream consumer is ready to handle.',
    pitfall: 'Calling ~block()~ inside the handler defeats this design and can fail on an event-loop thread. Keep the path non-blocking through the driver, or isolate unavoidable blocking work using an appropriate bounded scheduler.',
    task: 'Follow the branch for a missing book. Predict whether a database outage should follow that same branch.',
    term: ['Mono', 'A Reactor publisher that can emit at most one value, complete empty or terminate with an error.'],
    steps: [
      ['Handler','tower','Return a publisher from the endpoint','The handler receives a long identifier, asks the reactive catalog for a Mono and attaches response operators.','The handler is a Spring WebFlux controller. The return type lets the value, headers and status depend on the lookup.',
        '@GetMapping("/api/books/{id}")\nMono<ResponseEntity<Book>> byId(@PathVariable("id") long id) {\n    return catalog.find(id)\n        .map(ResponseEntity::ok)\n        .defaultIfEmpty(ResponseEntity.notFound().build());\n}'],
      ['Publisher','db',['One item arrives','The publisher completes empty'],[
        'After subscription the catalog produces a Book. The map operator receives this value and transforms it into an OK response.',
        'After subscription the catalog completes without a Book. The map callback never runs.'
      ],'The snippets use deterministic test publishers to isolate these two signal sequences. A real implementation could return the Mono from a reactive database client.',[
        'Mono<Book> lookup = Mono.just(new Book(42L, "Dune"));',
        'Mono<Book> lookup = Mono.empty();'
      ]],
      ['Response','monitor',['Write the book as JSON','Send a 404 response'],[
        'The mapped publisher contains an HTTP response. With a JSON codec available and JSON requested, the response body carries the book.',
        'The fallback supplies a 404 response without a body. No exception is needed to describe an absent resource.'
      ],'An error signal bypasses ~defaultIfEmpty~. Handle genuine failures separately so an outage is distinguishable from a missing book.',[
        'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{"id":42,"title":"Dune"}',
        'HTTP/1.1 404 Not Found'
      ],'HTTP excerpt']
    ],
    quiz: ['Which signal activates defaultIfEmpty?', ['An exception from the driver','Completion without a value','A book whose title is blank'],1,'The operator supplies a fallback when the upstream completes without emitting a value. An error is a separate signal.']
  },
  {
    group: 'Framework Modules', id: 'jdbc-template', title: 'Spring JDBC',
    summary: 'Run a parameterized query and see why a collection lookup differs from queryForObject.',
    doc: ref + 'data-access/jdbc/core.html', options: ['List lookup','Single-row lookup'],
    overview: 'Spring JDBC leaves the SQL visible while ~JdbcTemplate~ handles repetitive tasks such as creating statements, iterating through results and releasing resources. You supply parameter values and a callback that maps the current row to a Java object. JDBC failures are translated into Spring’s DataAccessException family.',
    mechanism: 'Imagine that an author has published two books. The SQL is valid in both scenarios, and both rows map cleanly. The difference is the caller’s cardinality contract. A list query accepts zero or many rows. A single-object query requires exactly one row, even when a column in that row could itself be null.',
    pitfall: 'Adding LIMIT 1 can hide a violated uniqueness assumption. Decide whether multiple rows are valid and use a database uniqueness constraint when a business key truly must be unique.',
    task: 'Switch between the two return shapes without changing the SQL. Predict the result for zero matching rows as well as two.',
    term: ['RowMapper', 'A JDBC callback that builds one object from the current ResultSet row while the template controls iteration.'],
    steps: [
      ['SQL','scroll','Bind the author as a parameter','The bookstore has two books by the chosen author. The placeholder lets JDBC bind that name separately from SQL syntax.','An explicit order makes the sample result reproducible. The code assumes an injected JdbcTemplate backed by a configured DataSource.',
        'String sql = "select id, title from books "\n    + "where author = ? order by id";\nString author = "Ursula K. Le Guin";'],
      ['Map','book','Read the current row','The mapper extracts the two selected columns. JdbcTemplate advances the cursor before handing each row to this callback.','Keep cursor movement and connection cleanup out of the mapper. Reusable mappers that hold no mutable per-query state are easy to share.',
        'RowMapper<BookView> mapper = (rs, rowNum) ->\n    new BookView(rs.getLong("id"), rs.getString("title"));'],
      ['Execute','db',['Allow multiple rows','Require exactly one row'],[
        '~query~ collects mapped results into a list. An empty list would also satisfy its contract.',
        '~queryForObject~ requests a single mapped result. The two returned rows violate that contract.'
      ],'Only the template method changes. Both calls use the same statement text, argument and row mapper.',[
        'List<BookView> books = jdbc.query(sql, mapper, author);',
        'BookView book = jdbc.queryForObject(sql, mapper, author);'
      ]],
      ['Result','monitor',['Both titles reach the caller','Spring reports a size mismatch'],[
        'The list contains both works. The caller can iterate over them in database order.',
        'Spring raises ~IncorrectResultSizeDataAccessException~. With no rows, it would throw the more specific EmptyResultDataAccessException.'
      ],'A lookup by primary key can reasonably expect at most one row. A lookup by author normally permits several.',[
        'A Wizard of Earthsea\nThe Left Hand of Darkness',
        'IncorrectResultSizeDataAccessException\nExpected 1 row, received 2'
      ],'Example result']
    ],
    quiz: ['Who advances the ResultSet cursor for a RowMapper?', ['JdbcTemplate','The mapped domain object','The controller'],0,'JdbcTemplate owns iteration. The callback receives an already-positioned row and returns one mapped object.']
  },
  {
    group: 'Framework Modules', id: 'r2dbc', title: 'Reactive SQL with R2DBC',
    summary: 'Use a reactive database client to compare the first matching row with a unique result.',
    doc: ref + 'data-access/r2dbc.html', options: ['Take first','Expect one'],
    overview: 'R2DBC defines a reactive API for relational database drivers. Spring’s ~DatabaseClient~ uses a ConnectionFactory to acquire connections and exposes results as publishers. The bookstore can compose a lookup with a WebFlux endpoint without converting a blocking JDBC call into a reactive-looking wrapper.',
    mechanism: 'A reader remembers a title but has forgotten the edition. Two books share that title. A query sorted by edition year can intentionally choose the newest row with ~first()~. If the application instead promises a unique lookup, ~one()~ treats additional rows as a contract violation. Both produce a Mono, yet their behavior differs.',
    pitfall: 'The first row has no reliable meaning without an explicit order. Specify a tie-breaker, and put a row limit in the SQL when the database should only produce one candidate.',
    task: 'Compare first and one with two matching editions. Predict how both would behave if the catalog had no match.',
    term: ['R2DBC', 'Reactive Relational Database Connectivity, a specification for reactive access to SQL databases.'],
    steps: [
      ['Query','scroll','Describe a repeatable ordering','The title is a bound value. A descending edition year puts the newest edition first and the ID resolves ties.','The example database contains the same title in editions from 2004 and 2021. The query returns only the year column.',
        'var editions = client.sql("SELECT edition_year FROM books "\n    + "WHERE title = :title ORDER BY edition_year DESC, id")\n    .bind("title", "The Secret Garden")\n    .map((row, meta) -> row.get("edition_year", Integer.class));'],
      ['Contract','gears',['Select the newest year','Check the uniqueness assumption'],[
        'The publisher will accept the first matching row. The remaining matches do not invalidate the result.',
        'The publisher must establish whether a second row exists. It signals a size error if the query returns more than one.'
      ],'The mapped column is non-null in this schema. Reactive streams cannot emit null as a regular element.',[
        'Mono<Integer> year = editions.first();',
        'Mono<Integer> year = editions.one();'
      ]],
      ['Subscribe','db',['Observe one value and completion','Observe a result-size error'],[
        'Subscription executes the query. The sorted result starts with 2021, so the publisher emits that year and completes.',
        'Both rows match the title. The publisher signals ~IncorrectResultSizeDataAccessException~ because the result exceeds the expected row count.'
      ],'StepVerifier from reactor-test subscribes and checks the resulting signals. For no matches, both contracts would complete empty.',[
        'StepVerifier.create(year)\n    .expectNext(2021)\n    .verifyComplete();',
        'StepVerifier.create(year)\n    .expectError(IncorrectResultSizeDataAccessException.class)\n    .verify();'
      ]]
    ],
    quiz: ['Which publisher detects duplicate rows for this title?', ['first()','one()','Both always reject duplicates'],1,'one() requires at most one row. first() deliberately selects the first available row.']
  },
  {
    group: 'Framework Modules', id: 'scheduling', title: 'Scheduled Tasks',
    summary: 'Predict the next inventory refresh by comparing fixed rates with fixed delays.',
    doc: ref + 'integration/scheduling.html', options: ['Fixed delay','Fixed rate'],
    overview: 'Spring’s scheduling support lets the application declare when a managed method should run. A ~TaskScheduler~ handles timing. A fixed delay starts counting after the current run finishes. A fixed rate targets a regular series of start times. The distinction becomes visible as soon as a job does real work.',
    mechanism: 'Our bookstore refreshes stock in four seconds and requests a ten-second interval. The trace assumes one synchronous task, an idle ThreadPoolTaskScheduler, and no scheduling overhead. These times are targets. A busy scheduler or a slow downstream system can delay actual execution.',
    pitfall: 'A scheduled bean runs separately in every application instance. For a single shared inventory job, plan for duplicate work or coordinate ownership across instances.',
    task: 'Compute three start times for each scenario. Then increase the job duration to eight seconds on paper and identify which interval changes.',
    term: ['TaskScheduler', 'Spring’s scheduling interface for running work once, periodically or according to a trigger.'],
    steps: [
      ['Setup','scroll','Enable scheduled method discovery','The application registers the schedule processor through a configuration class. It finds the annotated method on a managed inventory bean.','The trace uses a regular synchronous method with no arguments. A scheduler and an executor have different responsibilities.',
        '@Configuration\n@EnableScheduling\nclass JobsConfig {}'],
      ['Trigger','gears',['Measure from completion','Measure from the scheduled start'],[
        'The first job starts at second zero and ends at second four. A ten-second pause follows the end of the job.',
        'The first job starts at second zero. The next scheduled start is ten seconds from that first start.'
      ],'An explicit time unit keeps the interval legible. The method stays active for the entire refresh.',[
        '@Scheduled(fixedDelay = 10, timeUnit = TimeUnit.SECONDS)\npublic void refresh() { inventory.reload(); }',
        '@Scheduled(fixedRate = 10, timeUnit = TimeUnit.SECONDS)\npublic void refresh() { inventory.reload(); }'
      ]],
      ['Timeline','monitor',['Start every fourteen seconds','Target ten-second start intervals'],[
        'The second run begins at second 14 and finishes at second 18. The third starts ten seconds later at second 28.',
        'The second run begins at second 10 and finishes at second 14. The third starts at second 20.'
      ],'If a run lasts longer than its period, this scheduler can start a later run behind schedule. A fixed rate does not promise parallel execution of this periodic task.',[
        'Run 1    0–4 s\nRun 2   14–18 s\nRun 3   28–32 s',
        'Run 1    0–4 s\nRun 2   10–14 s\nRun 3   20–24 s'
      ],'Illustrative timeline']
    ],
    quiz: ['Which option leaves ten seconds of rest after every completed refresh?', ['A fixed rate of ten seconds','An initial delay of ten seconds','A fixed delay of ten seconds'],2,'Fixed delay measures the interval from completion of the preceding invocation.']
  },
  {
    group: 'Framework Modules', id: 'async-methods', title: 'Async Methods',
    summary: 'Send report generation to an executor and follow successful and failed futures.',
    doc: ref + 'integration/scheduling.html', options: ['Report generated','Report fails'],
    overview: 'A caller can hand expensive work to another thread while retaining a handle on the result. With ~@EnableAsync~ and proxy-based interception, Spring can submit an ~@Async~ method invocation to a configured executor. The result can be represented by a CompletableFuture, so the caller can compose follow-up work.',
    mechanism: 'The controller calls a separate report bean through its proxy. A named executor runs the export against a snapshot identified by ID. The worker either returns a completed future with a link or throws an exception. Spring exposes that outcome through the future returned to the caller.',
    pitfall: 'A call on ~this~ bypasses ordinary proxy interception. Invoke a separate managed bean and observe its future. Size the executor and queue deliberately, because an overloaded executor can reject submissions before the worker even begins.',
    task: 'Switch to the failing report. Decide which callback presents the failure and whether the caller had to wait before registering it.',
    term: ['TaskExecutor', 'A Spring abstraction for submitting a task to an execution strategy, such as a thread pool.'],
    steps: [
      ['Executor','gears','Configure a named worker pool','The ~reports~ executor has two worker threads and a queue for eight waiting tasks. We assume this submission is accepted.','The example uses lifecycle-managed initialization of the ThreadPoolTaskExecutor bean in an ~@EnableAsync~ configuration class.',
        '@Bean\nThreadPoolTaskExecutor reports() {\n    var pool = new ThreadPoolTaskExecutor();\n    pool.setCorePoolSize(2);\n    pool.setMaxPoolSize(2);\n    pool.setQueueCapacity(8);\n    return pool;\n}'],
      ['Submit','envelope','Call the proxied service','The caller gets a future from the proxy and can attach completion logic without blocking. This trace uses snapshot 42 or an unavailable snapshot 99.','Normal thread-bound transactions from the caller do not automatically follow the invocation into another worker thread. Pass identifiers or immutable data.',[
        'CompletableFuture<String> link = exports.create(42L);',
        'CompletableFuture<String> link = exports.create(99L);'
      ]],
      ['Worker','book',['Return a download path','Signal the missing snapshot'],[
        'The export renderer creates the report and returns its path. The asynchronous invocation completes successfully.',
        'The renderer cannot locate snapshot 99. Its exception causes the caller’s future to complete exceptionally.'
      ],'Both examples run the same method on the executor. The target returns a temporary completed future for a successful value, while the proxy supplies the caller’s asynchronous future.',[
        '@Async("reports")\npublic CompletableFuture<String> create(long id) {\n    String path = renderer.write(id); // /exports/42.csv\n    return CompletableFuture.completedFuture(path);\n}',
        '@Async("reports")\npublic CompletableFuture<String> create(long id) {\n    String path = renderer.write(id); // throws MissingSnapshot\n    return CompletableFuture.completedFuture(path);\n}'
      ]],
      ['Status','monitor',['Show the report path','Show a recovery message'],'The caller maps either outcome into a status string. The callback still works if the task completed before registration.','In a production workflow, record the original failure for diagnosis and avoid exposing internal exception details to the customer.',[
        'var status = link.handle((path, error) ->\n    error == null ? path : "Report unavailable");\n// /exports/42.csv',
        'var status = link.handle((path, error) ->\n    error == null ? path : "Report unavailable");\n// Report unavailable'
      ]]
    ],
    quiz: ['What lets the caller observe an exception thrown inside the worker?', ['The returned future','The executor bean name','A fixed-rate schedule'],0,'A future carries exceptional completion as well as successful results. A named pool only selects where the work runs.']
  },
  {
    group: 'Framework Modules', id: 'stomp', title: 'WebSocket & STOMP',
    summary: 'Route a stock inquiry through Spring Messaging and deliver updates to matching subscribers.',
    doc: ref + 'web/websocket/stomp/message-flow.html', options: ['Matching topic','Wrong topic'],
    overview: 'WebSocket supplies a persistent two-way connection. STOMP adds message commands and destinations. In Spring’s messaging model an inbound channel carries decoded messages, an application handler can produce an update, and a broker matches its destination against active subscriptions.',
    mechanism: 'Here a browser subscribes before requesting a stock update. The application prefix ~/app~ sends the inquiry to a controller. The broker prefix ~/topic~ carries its result. These prefixes come from our configuration. A client can initiate an inquiry and still miss the response if it subscribed to another topic.',
    pitfall: 'The built-in simple broker tracks subscriptions in memory. A disconnected browser can miss an update. Fetch a fresh stock snapshot when reconnecting if the display must reflect current availability.',
    task: 'Change only the subscription destination. Check whether the controller is still invoked and which outbound message the browser receives.',
    term: ['STOMP', 'A text-oriented messaging protocol with frames for sending messages and subscribing to destinations.'],
    steps: [
      ['Routes','tower','Set the application and broker prefixes','A configured STOMP endpoint has already accepted the browser connection. These prefixes determine which component processes each incoming destination.','The configuration implements WebSocketMessageBrokerConfigurer and uses ~@EnableWebSocketMessageBroker~. The WebSocket handshake endpoint is separate from the message destinations.',
        '@Override\npublic void configureMessageBroker(MessageBrokerRegistry registry) {\n    registry.setApplicationDestinationPrefixes("/app");\n    registry.enableSimpleBroker("/topic");\n}'],
      ['Subscribe','monitor','Register the browser’s interest',[
        'The browser subscribes to stock announcements. The simple broker has registered the subscription before the inquiry is sent.',
        'The browser accidentally subscribes to price announcements. The subscription succeeds, but stock updates use a different destination.'
      ],'The ID distinguishes subscriptions on one session. A matching destination still matters even when this client is also the sender.',[
        'SUBSCRIBE\nid:stock-panel\ndestination:/topic/stock',
        'SUBSCRIBE\nid:stock-panel\ndestination:/topic/prices'
      ],'STOMP headers'],
      ['Handler','gears','Process the stock inquiry','The browser sends the book ID to ~/app/check~. Spring strips the configured application prefix and invokes the method mapped to ~/check~.','The handler publishes its return value to the stock topic. The broker routes that value independently of who sent the inquiry.',
        '@MessageMapping("/check")\n@SendTo("/topic/stock")\npublic StockNotice check(long id) {\n    return inventory.read(id);\n}'],
      ['Broker','envelope',['Deliver an update','No matching subscription'],[
        'The broker finds the stock-panel subscription and sends a message through the outbound channel to the browser.',
        'The handler completed, but this session only follows prices. The broker has no matching stock subscription for this browser.'
      ],'Other subscribed sessions can still receive the update. A topic broadcast differs from a response addressed to just the sender.',[
        'Published to /topic/stock\nMatched stock-panel\nDelivered book 42, copies 5',
        'Published to /topic/stock\nNo match for stock-panel\nDelivered 0 frames to this session'
      ],'Broker trace']
    ],
    quiz: ['What made the browser miss the stock update?', ['The handler returned a value','Its subscription matched another destination','The browser also sent the inquiry'],1,'The broker compares the outgoing destination with active subscriptions. Sending the inquiry does not subscribe the sender.']
  },
  {
    group: 'Framework Modules', id: 'mockmvc', title: 'TestContext & MockMvc',
    summary: 'Exercise an MVC endpoint without a live server and discover a missing exception handler in a test.',
    doc: ref + 'testing/mockmvc/setup-options.html', options: ['Web context','Standalone setup'],
    overview: 'A direct Java call to a controller bypasses routing, argument resolution and exception handling. MockMvc exercises those parts of Spring MVC with mock servlet objects and the DispatcherServlet. An integration test can build it from a WebApplicationContext prepared by Spring’s TestContext framework. A focused test can assemble just a controller and selected infrastructure.',
    mechanism: 'The bookstore handles BookNotFound in global advice. Our web context registers the controller, its service and that advice. The standalone setup includes only the controller and its stub service. Both services throw the same plain runtime exception for book 99. The different outcome comes from which MVC components are present.',
    pitfall: 'Standalone tests do not discover the application’s global advice automatically. Add the advice explicitly or run a context-based test. Keep a separate live-server test for behavior that depends on actual sockets or the deployed servlet container.',
    task: 'Compare the same failing lookup in both setups. Find the one missing object that changes whether a 404 assertion can run.',
    term: ['MockMvc', 'Spring MVC’s server-side test API for dispatching mock servlet requests and checking responses.'],
    steps: [
      ['Fixture','book',['Use a web test context','Create a focused fixture'],[
        'JUnit Jupiter and Spring load the test configuration. The web context contains the controller, a stub service and a BookErrors advice bean.',
        'The test constructs the controller directly with a stub service. No application configuration is loaded.'
      ],'The service throws a BookNotFound with no ~@ResponseStatus~ annotation. Only the global advice maps that exception to 404.',[
        '@SpringJUnitWebConfig(StoreWebConfig.class)\nclass BooksWebTest {\n    @Autowired WebApplicationContext context;\n}',
        'var controller = new BookController(new MissingBookService());'
      ]],
      ['Setup','gears','Build the MVC test harness',[
        'MockMvc uses the actual mappings and exception resolvers in the supplied test context. TestContext can cache compatible contexts across tests.',
        'The standalone builder creates basic MVC infrastructure for the controller. This fixture has not supplied its BookErrors handler.'
      ],'Both paths use mock servlet objects. The difference is how much MVC configuration comes from the application.',[
        'MockMvc mvc = MockMvcBuilders.webAppContextSetup(context)\n    .build();',
        'MockMvc mvc = MockMvcBuilders.standaloneSetup(controller)\n    .build();'
      ]],
      ['Request','envelope',['Advice maps the missing book','The exception escapes the dispatch'],[
        'The request reaches the handler. The global exception handler sets the response status and the assertion passes.',
        'No resolver handles this application exception. The perform call throws before the status check can execute.'
      ],'The standalone failure describes an incomplete fixture. It does not establish that the deployed endpoint lacks a handler.',[
        'mvc.perform(get("/api/books/99"))\n    .andExpect(status().isNotFound()); // passes',
        'mvc.perform(get("/api/books/99")) // throws here\n    .andExpect(status().isNotFound());'
      ]],
      ['Check','flag',['Inspect the resolved exception','Install the missing advice'],[
        'Also check the resolved exception so an unrelated 404 from a missing route cannot satisfy the test.',
        'Pass the advice to the standalone builder. The same request now produces a handled 404 response.'
      ],'A small standalone fixture is helpful for edge cases. A context-based test also checks that the real controller advice is registered.',[
        'var result = mvc.perform(get("/api/books/99"))\n    .andExpect(status().isNotFound()).andReturn();\nassertInstanceOf(BookNotFound.class, result.getResolvedException());',
        'var fixed = MockMvcBuilders.standaloneSetup(controller)\n    .setControllerAdvice(new BookErrors()).build();\nfixed.perform(get("/api/books/99"))\n    .andExpect(status().isNotFound());'
      ]]
    ],
    quiz: ['What does webAppContextSetup contribute in this example?', ['A real network listener','A production database','The test context’s registered MVC configuration'],2,'MockMvc dispatches locally. The context provides the advice, mappings and other MVC components configured for this test.']
  }
]
