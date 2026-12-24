// The REST examples use Spring MVC's servlet stack and a fictional bookstore.
const mvc = 'https://docs.spring.io/spring-framework/reference/web/webmvc/'
export default [
  {
    group: 'REST API', id: 'rest-resources', title: 'Resources & HTTP Verbs',
    summary: 'Design a book collection and compare creating a new resource with replacing an existing one.',
    doc: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-9.3.3',
    options: ['POST a new book', 'PUT a replacement'],
    overview: 'A REST client addresses resources through URIs and exchanges representations such as JSON. In this bookstore, ~/api/books~ identifies the collection and ~/api/books/42~ identifies one book. GET reads the selected resource. POST asks the collection to process a submission. PUT supplies the desired state at a specific URI. DELETE asks the server to remove the association between that URI and its current resource.',
    mechanism: 'Our create operation lets the server choose an ID and returns ~201 Created~ with a ~Location~ header. Our replacement operation targets an existing book, replaces every client-writable field and returns ~204 No Content~. Returning 200 with the updated representation would also be possible. If an API permits PUT to create a previously absent resource, successful creation requires 201. Document how your endpoint handles that case.',
    pitfall: 'A timeout can occur after the server commits. Replaying a create POST can insert another book. For retriable creation, define an idempotency key contract and store the key and creation result atomically. Repeating an identical PUT should have the same intended effect on the resource, although response statuses can vary.',
    task: 'Compare who chooses the ID in the two runs. Imagine losing the first response and resending the same request. Predict the number of books after the retry.',
    term: ['Idempotent method', 'An HTTP method whose intended effect on the server is the same for one or several identical requests.'],
    steps: [
      ['Target','monitor',['Address the collection','Address book 42'],[
        'The client has a title and author. It sends the representation to the collection and leaves ID assignment to the server.',
        'The client knows book 42 exists. It targets that URI and supplies the complete set of writable fields, including the revised title.'
      ],'These request excerpts omit the host and transport framing. The server controls the ID and creation timestamp. Neither belongs in the write model.',[
        'POST /api/books HTTP/1.1\nContent-Type: application/json\n\n{"title":"Dune","author":"Frank Herbert"}',
        'PUT /api/books/42 HTTP/1.1\nContent-Type: application/json\n\n{"title":"Dune (Revised)","author":"Frank Herbert"}'
      ],'HTTP request'],
      ['Mapping','tower',['Match the creation handler','Bind the path identifier'],[
        'The controller has a class-level ~@RequestMapping("/api/books")~. Spring matches the POST method and reads the body into BookWrite.',
        'Spring matches the PUT route, converts the path variable to a long and reads the body into BookWrite. The path identifies the row.'
      ],'A dedicated write model separates the two writable properties from the response type. Assume its title and author are constrained with ~@NotBlank~.',[
        '@PostMapping\nResponseEntity<BookView> create(\n        @Valid @RequestBody BookWrite input) {\n    return createResponse(input);\n}',
        '@PutMapping("/{id}")\nResponseEntity<Void> replace(\n        @PathVariable("id") long id,\n        @Valid @RequestBody BookWrite input) {\n    return replaceResponse(id, input);\n}'
      ]],
      ['Write','db',['Assign a new identifier','Replace the writable state'],[
        'The service inserts the book and returns a view with a generated ID. The controller builds a URI using the new ID and the current collection path.',
        'The service loads book 42 and assigns both submitted properties. In this API a missing target raises BookNotFound, mapped to 404.'
      ],'The write happens inside the service transaction. In a concurrent editing workflow, use a version check or conditional request to protect against lost updates.',[
        'BookView created = books.create(input);\nURI location = ServletUriComponentsBuilder\n    .fromCurrentRequestUri().path("/{id}")\n    .buildAndExpand(created.id()).toUri();\nreturn ResponseEntity.created(location).body(created);',
        'books.replaceExisting(id, input);\nreturn ResponseEntity.noContent().build();'
      ]],
      ['Response','envelope',['Return a resource address','Acknowledge without a body'],[
        'The creation response includes both a representation and the URL of the new book. The client can use Location for the next GET.',
        'The server confirms replacement with status 204. The client must skip JSON parsing because this response has no body.'
      ],'The two examples use independent starting states. The generated ID in the POST run happens to equal the existing ID in the PUT run.',[
        'HTTP/1.1 201 Created\nLocation: https://store.example/api/books/42\nContent-Type: application/json\n\n{"id":42,"title":"Dune","author":"Frank Herbert"}',
        'HTTP/1.1 204 No Content'
      ],'HTTP response']
    ],
    quiz: ['The server assigns a new ID after POST. Which field should the client follow to read that book?', ['Content-Type','Location','Accept'],1,'Location identifies the primary resource created by the request. The other two fields describe representation formats.']
  },
  {
    group: 'REST API', id: 'rest-binding', title: 'JSON Bodies & Validation',
    summary: 'Trace two 400 responses to different stages of JSON request processing.',
    doc: mvc + 'mvc-controller/ann-methods/requestbody.html',
    options: ['Blank title','Malformed JSON'],
    overview: 'A JSON request body passes through two distinct checks. First, Spring MVC asks an HTTP message converter to read the bytes into a Java value of the declared type. Then ~@Valid~ requests validation of that value through a configured validator. A body can be valid JSON and still describe an invalid book.',
    mechanism: 'A handler adapter resolves arguments before invoking the controller. In these examples the JSON reader is available, a Jakarta Bean Validation provider is configured, and the method has no adjacent BindingResult or separate method-level constraints. A readability failure and a field validation failure therefore raise different exceptions before any catalog write. Both normally map to status 400.',
    pitfall: 'Avoid exposing parser stack traces or echoing full request bodies. Offer a stable error category and a field name when one is available. A client can then fix malformed syntax separately from a missing business value.',
    task: 'Find the first step at which the traces diverge. Repair the second JSON document and predict which additional edit the first document still needs.',
    term: ['@RequestBody', 'An MVC annotation that asks a message converter to read the HTTP request body into a handler argument.'],
    steps: [
      ['Submit','envelope',['Submit a whitespace title','Submit a truncated document'],[
        'The document is syntactically correct. The title contains only spaces, which fails the bookstore’s nonblank rule.',
        'The document stops before the closing brace. The title itself would have satisfied the field constraint.'
      ],'Both clients declare ~application/json~. The examples isolate request-body errors from unsupported media types.',[
        'POST /api/books HTTP/1.1\nContent-Type: application/json\n\n{"title":"   ","pages":412}',
        'POST /api/books HTTP/1.1\nContent-Type: application/json\n\n{"title":"Dune","pages":412'
      ],'HTTP request'],
      ['Contract','scroll','Select the input model','The handler signature supplies a target type and asks MVC to validate it. Creation never runs if argument resolution fails.','~@NotBlank~ rejects null, empty and whitespace-only titles. ~@Positive~ checks non-null values, so ~@NotNull~ separately requires the page count.',
        'record NewBook(@NotBlank String title,\n               @NotNull @Positive Integer pages) {}\n\n@PostMapping(path = "/api/books", consumes = "application/json")\nResponseEntity<BookView> create(@Valid @RequestBody NewBook book) {\n    return createResponse(books.create(book));\n}'],
      ['Decode','gears',['Construct the record','Reject unreadable input'],[
        'The converter creates the record. The spaces survive deserialization, so the validator has a real value to inspect.',
        'The JSON reader cannot finish the object. MVC raises ~HttpMessageNotReadableException~ and has no completed record to validate.'
      ],'Spring resolves the reader using the request media type and the target Java type. JSON decoding here is separate from form property binding.',[
        'Decoded type   NewBook\nTitle          "   "\nPages          412\nNext           Bean Validation',
        'Decoded type   unavailable\nReason         Unexpected end of JSON\nNext           Exception resolution'
      ],'Argument resolution trace'],
      ['Validate','book',['Record a title violation','Skip object validation'],[
        'Bean Validation rejects the title. Without an immediately following Errors or BindingResult argument, MVC raises ~MethodArgumentNotValidException~ in this example.',
        'There is no validation result to inspect. A request-body exception handler can explain that the document could not be decoded.'
      ],'These example handlers belong inside a ~@RestControllerAdvice~ class. They expose a useful public explanation and keep parser details internal.',[
        '@ExceptionHandler(MethodArgumentNotValidException.class)\nProblemDetail invalid(MethodArgumentNotValidException ex) {\n    String field = ex.getBindingResult().getFieldErrors().stream()\n        .map(FieldError::getField).findFirst().orElse("request");\n    return ProblemDetail.forStatusAndDetail(\n        HttpStatus.BAD_REQUEST, "Invalid field " + field);\n}',
        '@ExceptionHandler(HttpMessageNotReadableException.class)\nProblemDetail unreadable() {\n    return ProblemDetail.forStatusAndDetail(\n        HttpStatus.BAD_REQUEST, "Check the JSON structure");\n}'
      ]],
      ['Fix','monitor',['Provide a meaningful title','Close the JSON object'],[
        'The client can keep the original page count and supply a nonblank title. The next request can now reach the controller.',
        'Adding the missing closing brace produces a readable document. Both constraints now pass.'
      ],'A passing body check establishes only the shape and local constraints. A service may still reject a duplicate ISBN or another business conflict.',[
        '400 Bad Request\nInvalid field title\n\nRetry body\n{"title":"Dune","pages":412}',
        '400 Bad Request\nCheck the JSON structure\n\nRetry body\n{"title":"Dune","pages":412}'
      ],'Client recovery']
    ],
    quiz: ['Which failure means the JSON was decoded into a NewBook before rejection?', ['An unclosed JSON object','An unsupported request media type','A @NotBlank violation on title'],2,'The validator can inspect a field only after the converter produces a target object in this flow.']
  },
  {
    group: 'REST API', id: 'rest-negotiation', title: 'Content Negotiation',
    summary: 'Compare a JSON response with a 406 when a client accepts only XML.',
    doc: mvc + 'mvc-controller/ann-requestmapping.html#mapping-produces',
    options: ['JSON accepted','XML only'],
    overview: 'A representation is the format in which a resource travels. The client advertises the response formats it can use through ~Accept~. A request with a body describes its own format through ~Content-Type~. On a controller mapping, ~consumes~ restricts incoming bodies and ~produces~ restricts possible responses.',
    mechanism: 'Spring MVC considers requested media types when selecting a handler. After invocation it also needs a registered converter that can write the returned Java type in the negotiated format. Our endpoint explicitly produces JSON and has a JSON converter. The XML-only request fails during mapping, before the repository is touched.',
    pitfall: 'Adding an XML serializer alone cannot widen a JSON-only mapping. To offer another format, allow it in the mapping, install a compatible writer and test the response headers. When a shared cache serves multiple representations, use ~Vary: Accept~ so a stored format can be matched correctly.',
    task: 'Compare the two Accept headers and count service invocations. Predict the outcome if the XML client also accepts JSON with a lower preference.',
    term: ['Content negotiation', 'Selection of a response representation compatible with the request and the server’s supported media types.'],
    steps: [
      ['Accept','monitor',['Send two preferences','Request XML exclusively'],[
        'The client prefers JSON and accepts XML at lower priority. The default quality value is 1, and 0.5 indicates a less preferred option.',
        'The client declares only XML. It supplies no wildcard or fallback type.'
      ],'The GET request has no body. Supplying a request Content-Type would not express which format the client wants to receive.',[
        'GET /api/books/42 HTTP/1.1\nAccept: application/json, application/xml;q=0.5',
        'GET /api/books/42 HTTP/1.1\nAccept: application/xml'
      ],'HTTP request'],
      ['Match','tower',['Select the JSON handler','Reject the representation'],[
        'The path, method and requested response media type all match. Spring can now invoke the controller.',
        'The method and path match, but its ~produces~ condition cannot satisfy the Accept header. There is no alternative handler for this resource.'
      ],'With the default MVC negotiation setup, Accept drives the requested media types. This example has no URL parameter override.',
        '@GetMapping(path = "/api/books/{id}", produces = "application/json")\nBookView get(@PathVariable("id") long id) {\n    return books.get(id);\n}'],
      ['Convert','gears',['Serialize the returned view','Resolve a media-type exception'],[
        'The service returns a BookView. A compatible ~HttpMessageConverter~ serializes it as JSON and MVC writes the matching response Content-Type.',
        'The handler was never invoked. MVC resolves ~HttpMediaTypeNotAcceptableException~ with status 406, so no book representation is serialized.'
      ],'Status 415 applies to an unsupported request body format, for example sending XML to a JSON-only POST. Here the disagreement concerns the response.',[
        'Handler calls    1\nService calls    1\nWriter           JSON converter',
        'Handler calls    0\nService calls    0\nBook writer      none'
      ],'MVC trace'],
      ['Response','envelope',['Read the JSON representation','Retry with a supported Accept header'],[
        'The response declares application/json. A client can now parse the payload as the book view it requested.',
        'A client able to handle JSON can retry with ~Accept: application/json~. An XML-only client needs another representation from the server.'
      ],'Here a MockMvc test checks each status. A compatibility assertion allows response media type parameters without hard-coding a charset.',[
        'mvc.perform(get("/api/books/42")\n        .accept("application/json", "application/xml;q=0.5"))\n    .andExpect(status().isOk())\n    .andExpect(content().contentTypeCompatibleWith("application/json"));',
        'mvc.perform(get("/api/books/42").accept("application/xml"))\n    .andExpect(status().isNotAcceptable());'
      ]]
    ],
    quiz: ['A JSON-only GET receives Accept: application/xml. Which status fits this mapping?', ['406 Not Acceptable','415 Unsupported Media Type','201 Created'],0,'The client cannot use any representation offered by this GET. Status 415 would concern the format of a submitted body.']
  },
  {
    group: 'REST API', id: 'rest-pagination', title: 'Pagination & Sorting',
    summary: 'Turn page, size and sort parameters into two predictable windows over a catalog.',
    doc: 'https://docs.spring.io/spring-data/commons/reference/repositories/core-extensions.html',
    options: ['First page','Second page'],
    overview: 'A paginated collection lets clients request a limited window of results. Spring Data web support resolves ~page~, ~size~ and ~sort~ query parameters into a Pageable argument. The default page number starts at zero. Sorting must define a repeatable order before the database can choose which rows belong in a window.',
    mechanism: 'Our catalog contains five entries sorted by title and ID. They are book 7 Beloved, book 12 Dune, book 42 Dune, book 51 Emma and book 60 Persuasion. With two rows per page, the Dune editions fall on opposite sides of a boundary. Sorting by ID after title fixes their order. A ~Page~ exposes totals and may require a count query. A ~Slice~ can answer whether more results exist without requesting an exact total.',
    pitfall: 'A unique ordering handles ties, but an insertion ahead of the current offset can still shift later pages. For a large, changing catalog, consider a cursor carrying the last title and ID. Keep its comparison and index aligned with the requested order.',
    task: 'Find the two Dune IDs on consecutive pages. Predict the offset, number of results and hasNext value for page 2.',
    term: ['Pageable', 'A Spring Data request for a particular page size, zero-based page number and ordering.'],
    steps: [
      ['Request','monitor',['Request the first two rows','Skip the first two rows'],[
        'The client asks for page zero with two rows per page. Repeated sort parameters give title priority and use ID to break ties.',
        'The client changes only the page number. Keeping size and order fixed preserves the intended page boundary.'
      ],'Assume the catalog stays unchanged across these requests. The API uses default zero-based indexing and an ascending sort on both properties.',[
        'GET /api/books?page=0&size=2&sort=title,asc&sort=id,asc HTTP/1.1',
        'GET /api/books?page=1&size=2&sort=title,asc&sort=id,asc HTTP/1.1'
      ],'HTTP request'],
      ['Resolve','gears','Build a Pageable for the endpoint','Spring Data’s argument resolver prepares the page number, size and sort. The controller checks sort keys against a public allowlist before delegating.','Configure a maximum accepted size on the resolver to bound work. These inputs are within the limit. A resolved Sort name is client input and still needs an application-level check.',
        '@GetMapping("/api/books")\nBookPage list(Pageable request) {\n    for (Sort.Order order : request.getSort()) {\n        if (!Set.of("title", "id").contains(order.getProperty())) {\n            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);\n        }\n    }\n    return catalog.page(request);\n}'],
      ['Window','db',['Read from offset zero','Read from offset two'],[
        'The offset is ~0 × 2 = 0~. After sorting, the database yields Beloved and the Dune edition with the lower ID.',
        'The offset is ~1 × 2 = 2~. The database skips two ordered rows and yields the second Dune edition followed by Emma.'
      ],'The example uses a SQL dialect with LIMIT and OFFSET. A repository accepting Pageable translates the sort and window into the store’s query syntax.',[
        'SELECT id, title FROM books\nORDER BY title ASC, id ASC\nLIMIT 2 OFFSET 0;\n-- 7 Beloved, 12 Dune',
        'SELECT id, title FROM books\nORDER BY title ASC, id ASC\nLIMIT 2 OFFSET 2;\n-- 42 Dune, 51 Emma'
      ],'Illustrative SQL'],
      ['Page','book','Map the result to a public response','The service maps the entities to BookView and builds an application-owned response type. Here we deliberately include totalElements for a page-number control.','For a stable public wire format, choose explicit fields instead of relying on the internal JSON shape of a framework implementation. The calculated page count here is three.',
        'record BookPage(List<BookView> items, int page,\n                long totalElements, boolean hasNext) {}\n\n// In catalog.page\nPage<BookView> p = books.findAll(request).map(BookView::from);\nreturn new BookPage(p.getContent(), p.getNumber(),\n    p.getTotalElements(), p.hasNext());'],
      ['Client','envelope',['Offer the second page','Offer the final page'],[
        'The response names page zero. Another page exists, so the UI can request page one with the same sorting and size.',
        'The response names page one. There is one remaining item, so the UI can request page two.'
      ],'Page two uses offset four. It contains just Persuasion, and hasNext is false. A partial final page is a normal successful response.',[
        '{"items":[{"id":7,"title":"Beloved"},{"id":12,"title":"Dune"}],\n "page":0,"totalElements":5,"hasNext":true}',
        '{"items":[{"id":42,"title":"Dune"},{"id":51,"title":"Emma"}],\n "page":1,"totalElements":5,"hasNext":true}'
      ],'JSON response']
    ],
    quiz: ['Why add id after title to the sort?', ['It avoids every count query','It defines an order between equal titles','It makes the first page number one'],1,'The two copies of Dune have the same title. Their distinct IDs decide which one falls on each page in an unchanged catalog.']
  },
  {
    group: 'REST API', id: 'rest-conditional', title: 'HTTP Caching & ETags',
    summary: 'Revalidate a stored book representation and compare a bodyless 304 with a fresh 200.',
    doc: mvc + 'mvc-caching.html',
    options: ['Book unchanged','New edition data'],
    overview: 'An HTTP cache stores a response near the caller. A freshness policy tells it how long it may reuse that response without contacting the origin. An entity tag, or ETag, is an opaque validator for a particular representation. Once the stored response becomes stale, a client can ask whether its copy is still usable by sending ~If-None-Match~.',
    mechanism: 'The browser has a private cached JSON representation tagged "book-42-v7" and a 60-second freshness lifetime. After 65 seconds the browser sends a conditional GET. Spring MVC compares the request validator with the ETag supplied by the controller. A match allows a bodyless ~304 Not Modified~. A mismatch leads to a normal 200 with a replacement representation and validator.',
    pitfall: 'For a strong ETag, every change to the representation bytes must produce a new value. A book-row version alone can miss updates to an embedded author, localization or serialization. Include every contributing version and representation variant, or compute a suitable validator over the rendered representation.',
    task: 'Compare how many response bodies cross the network across both requests. Find the service call that still happens on a 304 in this implementation.',
    term: ['ETag', 'An HTTP validator for a selected representation, returned by a server and reused by a client in conditional requests.'],
    steps: [
      ['Store','chest','Cache the first response','At second zero the browser receives a 200 response and stores its JSON, ETag and freshness policy. The private directive limits storage to private caches.','While fresh, this response can normally satisfy a matching GET without a network exchange. The trace assumes a cacheable request and no forced reload.',
        'HTTP/1.1 200 OK\nCache-Control: private, max-age=60\nETag: "book-42-v7"\nContent-Type: application/json\n\n{"id":42,"title":"Dune"}','Initial response'],
      ['Validate','envelope','Send a conditional GET','After 65 seconds the stored response is stale. The browser includes its previous validator in ~If-None-Match~ on a new GET.','The tag is opaque to the browser. The client returns the quoted value intact. It does not need to parse the embedded version.',
        'GET /api/books/42 HTTP/1.1\nAccept: application/json\nIf-None-Match: "book-42-v7"','HTTP request'],
      ['Origin','tower',['The server still has version 7','The server now has version 8'],[
        'The service loads the current snapshot. The representation and its strong validator are unchanged.',
        'The book title changed. The snapshot supplies a new representation version, so the controller generates a different validator.'
      ],'The example assumes one deterministic JSON format and a representation version that changes whenever those bytes change. The tag and body must come from a consistent snapshot.',[
        'BookSnapshot snapshot = books.snapshot(42L);\nString tag = snapshot.etag(); // "book-42-v7"',
        'BookSnapshot snapshot = books.snapshot(42L);\nString tag = snapshot.etag(); // "book-42-v8"'
      ]],
      ['Compare','gears',['The validators match','The validators differ'],[
        'Spring checks the ResponseEntity ETag against the conditional GET. The existing copy is suitable, so MVC skips writing the response body.',
        'The old tag does not match the new ETag. MVC selects the JSON writer and sends the current view.'
      ],'This approach can save serialization and transfer, but ~books.snapshot~ has already run. If version metadata is cheap to read, ~WebRequest.checkNotModified~ can allow an earlier return before loading a large body.',
        '@GetMapping(path = "/api/books/{id}", produces = "application/json")\nResponseEntity<BookView> get(@PathVariable("id") long id) {\n    BookSnapshot snapshot = books.snapshot(id);\n    return ResponseEntity.ok()\n        .cacheControl(CacheControl.maxAge(Duration.ofSeconds(60)).cachePrivate())\n        .eTag(snapshot.etag())\n        .body(snapshot.view());\n}'],
      ['Reuse','monitor',['Keep the existing JSON','Replace the stored JSON'],[
        'The browser updates cache metadata and reuses its original body. Two HTTP requests have transferred just one book representation.',
        'The browser stores the new JSON and ETag for future requests. Two HTTP requests have transferred two book representations.'
      ],'These are response excerpts. A 304 is a successful validation outcome and contains no book body for a JSON decoder to parse.',[
        'HTTP/1.1 304 Not Modified\nCache-Control: private, max-age=60\nETag: "book-42-v7"',
        'HTTP/1.1 200 OK\nCache-Control: private, max-age=60\nETag: "book-42-v8"\nContent-Type: application/json\n\n{"id":42,"title":"Dune (Revised)"}'
      ],'HTTP response']
    ],
    quiz: ['What work still runs on the 304 path in the shown controller?', ['Sending the complete JSON again','Parsing a fresh JSON response body','Loading the current snapshot'],2,'The controller constructs its ResponseEntity before MVC compares its ETag with If-None-Match. The snapshot lookup has already happened.']
  }
]
