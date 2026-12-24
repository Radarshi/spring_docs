// Each trace starts with an independent fixture. Examples use jakarta.persistence.
const spec = 'https://jakarta.ee/specifications/persistence/3.2/jakarta-persistence-spec-3.2#'
export default [
  {
    group:'JPA', id:'jpa-mapping', title:'Entity Mapping & Identity',
    summary:'Map a Book to a row and compare two lookups when the titles happen to match.',
    doc:spec+'a132', options:['Same ID','Same title'],
    overview:'Jakarta Persistence (JPA) defines how a Java application works with persistent entities. A provider such as Hibernate implements that contract. The bookstore maps ~Book~ to a table and identifies each book by a primary key. Two editions may share a title but have different identities, so a title alone cannot tell the application which row to update.',
    mechanism:'An ~EntityManager~ works with a persistence context that tracks one managed object per persistent identity. Within the same context, looking up the same entity type and key returns that managed object. A later transaction with a fresh context can load a different Java object representing the same database row. Java reference identity, business equality and persistent identity answer different questions.',
    pitfall:'Changing a primary key after persistence makes entity behavior undefined. Use a stable key and keep editable business values in ordinary attributes. Keep field and getter mappings consistent or declare the access strategy explicitly.',
    task:'Compare IDs 42 and 43, both titled Orbit. Predict which title changes after a rename. Then run the same-ID case and compare the Java references.',
    term:['Entity identity','The entity type and primary key that distinguish one persistent entity from another.'],
    steps:[
      ['Mapping','book','Map Java fields to columns','The ~Book~ entity uses a manually assigned Long key and a title. The table is named ~books~ and its columns are ~book_id~ and ~display_title~.','Placing the mapping annotations on fields selects field access here. The provider reads or writes these fields directly. A portable entity needs a public or protected no-argument constructor.','@Entity\n@Table(name = "books")\nclass Book {\n    @Id @Column(name = "book_id")\n    private Long id;\n    @Column(name = "display_title")\n    private String title;\n\n    protected Book() {}\n    String title() { return title; }\n    void rename(String name) { title = name; }\n}'],
      ['Lookup','db','Load book 42','Within an active transaction, ~find~ requests a Book by its primary key. The fixture contains two Orbit editions with IDs 42 and 43.','The first lookup in this empty context obtains a managed object. A provider can use a shared cache or the database to get its state. A missing ID would yield null.','Book first = em.find(Book.class, 42L);\nassertEquals("Orbit", first.title());\nassertTrue(em.contains(first));'],
      ['Context','chest',['Look up 42 again','Look up 43 instead'],
        ['The same entity type and ID are already present. The context returns the reference held in ~first~.','The title matches but the primary key changes. The context holds two distinct managed Book objects.'],
        'The reference checks below apply within this context. They make no assumption about a custom equals method or the number of SQL statements.',
        ['Book second = em.find(Book.class, 42L);\nassertSame(first, second);','Book second = em.find(Book.class, 43L);\nassertEquals(first.title(), second.title());\nassertNotSame(first, second);']],
      ['Rename','gears',['One object, two references','Only book 42 changes'],
        ['Both variables refer to the same instance. The new title is visible through ~second~ immediately, before any database synchronization.','The second edition keeps its original title. A change to the first entity does not spread to a different entity with matching text.'],
        'Flushing sends pending changes to the database inside the transaction. They can still be rolled back. A successful commit makes the change durable.',
        ['first.rename("Orbit Revised");\nassertEquals("Orbit Revised", second.title());\nem.flush();','first.rename("Orbit Revised");\nassertEquals("Orbit", second.title());\nem.flush();']]
    ],
    quiz:['Which lookup must return the same managed Book reference while it remains in this context?',['Book 43 with the same title','Book 42 again in this context','Book 42 in a different context'],1,'The persistence context tracks one object per entity identity. A matching title or a lookup in another context does not imply the same Java reference.']
  },
  {
    group:'JPA', id:'jpa-states', title:'Entity States & Merge',
    summary:'Detach a book, merge its edits, and see which Java object the persistence context tracks.',
    doc:spec+'a1929', options:['Edit merged copy','Edit detached original'],
    overview:'An entity can be new, managed, detached or removed. A new Java object has no persistent record yet. Persisting it starts management. Detaching it stops automatic tracking while preserving its in-memory values. Removing a managed entity schedules deletion. These operations change the relationship between the object and the persistence context, often before SQL runs.',
    mechanism:'Merging a detached entity copies its state to a managed instance and returns that instance. Later edits to the detached input are invisible to automatic synchronization. This experiment uses one active transaction, an initially empty table and a Book constructor that assigns an ID and title. An explicit flush and clear let us check the stored state through a fresh lookup.',
    pitfall:'Merging a partially filled object can overwrite existing fields with nulls or defaults. For a single-field edit, load the managed entity inside a transaction and update just the authorized field. Keep a version attribute when stale edits must be detected.',
    task:'Both runs call merge with the same title. Predict whether the next rename reaches storage, then check which reference passes ~em.contains~.',
    term:['Detached entity','An entity with persistent identity that is no longer managed by its persistence context.'],
    steps:[
      ['New','sprout','Create a Java object','The constructor gives this book ID 70 and the title Draft. Assigning an ID alone does not register the object for persistence.','A generated key would have its own assignment timing. We use an application-assigned key to keep the object state and key generation separate.','Book original = new Book(70L, "Draft");\nassertFalse(em.contains(original));'],
      ['Managed','chest','Persist and synchronize the insert','Calling ~persist~ makes the new object managed. The explicit flush makes the pending insertion reach the database before we detach the object.','A provider can insert earlier than flush. A flush is a synchronization point within the current transaction, so this book can still disappear on rollback.','em.persist(original);\nassertTrue(em.contains(original));\nem.flush();'],
      ['Detached','portal','Stop tracking the original','After ~detach~, a rename to Review lives only on the Java object. The database row still holds Draft.','Detaching one entity is narrower than clearing the entire context. A transaction-scoped context also detaches its managed entities when the context ends.','em.detach(original);\noriginal.rename("Review");\nassertFalse(em.contains(original));'],
      ['Merge','gears',['Rename the tracked result','Rename the untracked input'],
        ['The managed copy receives Review during merge. Renaming that copy to Published gives the provider a new change to synchronize.','Merge copies Review to a managed object. Renaming the original afterward changes only the detached object.'],
        'The reference returned by merge is the one to use for subsequent managed changes. The detached original remains detached in both runs.',
        ['Book tracked = em.merge(original);\nassertTrue(em.contains(tracked));\ntracked.rename("Published");','Book tracked = em.merge(original);\nassertFalse(em.contains(original));\noriginal.rename("Published");']],
      ['Reload','db',['Read back Published','Read back Review'],
        ['After flush and clear, the next lookup sees Published. The final edit reached the managed object.','The new lookup sees Review. The detached original still says Published, which can mislead a test that only inspects that variable.'],
        'Flush before clear to avoid losing changes waiting in the persistence context. For a deletion, remove a managed entity and synchronize the resulting delete instead.',
        ['em.flush();\nem.clear();\nassertEquals("Published", em.find(Book.class, 70L).title());','em.flush();\nem.clear();\nassertEquals("Review", em.find(Book.class, 70L).title());']]
    ],
    quiz:['A detached Book was passed to merge. Which reference should receive the next edit?',['The value returned by merge','The original detached Book','A new Book with the same ID'],0,'The returned entity is managed. The original supplies a snapshot of state and remains detached.']
  },
  {
    group:'JPA', id:'jpa-relations', title:'Relationships & Cascade',
    summary:'Persist a book and edition together, then check which side actually writes the foreign key.',
    doc:spec+'a516', options:['Set both sides','Collection only'],
    overview:'The bookstore represents one book with several editions. Each Edition has a reference to its Book, and the Book holds a collection of editions. In this bidirectional one-to-many mapping, the many-to-one field owns the relationship. The book collection points back to that field using ~mappedBy~. The owner determines the database link.',
    mechanism:'Cascading and ownership answer separate questions. ~CascadeType.PERSIST~ tells JPA to persist new editions when the book is persisted. The child’s ~book~ field supplies the value for ~book_id~. In this exercise the database permits a null foreign key, making it possible to observe a saved edition whose link is missing. A mandatory foreign key could reject that insert instead.',
    pitfall:'Adding an edition only to the inverse collection can look correct until the context is cleared. Put both assignments in one method and test a reload. Choose orphanRemoval only when removing a privately owned child should also delete it.',
    task:'After each run, predict the number of Edition rows and the number linked to book 42. Explain why those two counts can differ even when persist cascades.',
    term:['Owning side','The side of a mapped association whose state determines how JPA updates the relationship in storage.'],
    steps:[
      ['Book','book','Configure the inverse collection','The Book entity has a collection mapped by the ~book~ field on Edition. Persist cascades from the parent through this collection.','The value of mappedBy is a Java attribute name. A column name such as book_id would point to the wrong thing here.','// In @Entity Book\n@Id Long id;\n@OneToMany(mappedBy = "book", cascade = CascadeType.PERSIST)\nList<Edition> editions = new ArrayList<>();'],
      ['Edition','scroll','Map the foreign key owner','The child maps ~book_id~ with ~@ManyToOne~ and ~@JoinColumn~. This field decides which book the edition references.','The example assumes a nullable column and no database trigger that fills it automatically. Both entities have ordinary no-argument constructors and constructors accepting assigned IDs.','// In @Entity Edition\n@Id Long id;\n@ManyToOne(optional = true)\n@JoinColumn(name = "book_id", nullable = true)\nBook book;'],
      ['Link','gears',['Connect both directions','Change only the collection'],
        ['Both objects agree. The book contains the edition, and the edition references that book.','The book appears to contain one edition, but the child still has a null book field. The graph now disagrees about the relationship.'],
        'A helper on Book can perform both assignments. Moving an existing child may also require removing it from the old parent collection.',
        ['Book b = new Book(42L);\nEdition e = new Edition(9L);\nb.editions.add(e);\ne.book = b;','Book b = new Book(42L);\nEdition e = new Edition(9L);\nb.editions.add(e);\nassertNull(e.book);']],
      ['Persist','chest','Cascade reaches the new edition','In an active transaction, the parent persist operation also makes the new edition managed. Both runs insert the two entities.','The PERSIST cascade does not imply REMOVE or MERGE. Pick the lifecycle operations that match the domain rather than propagating every operation by habit.','em.persist(b);\nassertTrue(em.contains(e));\nem.flush();\nem.clear();'],
      ['Reload','db',['One edition belongs to book 42','The edition exists without a book'],
        ['The foreign key stores 42. Reloading the collection finds edition 9.','The edition row exists with a null foreign key. Reloading the book yields an empty collection.'],
        'Reload inside the active transaction so the collection can initialize while the persistence context is available. A check of the old Java list alone would miss this bug.',
        ['Book fresh = em.find(Book.class, 42L);\nassertEquals(1, fresh.editions.size());\nassertSame(fresh, em.find(Edition.class, 9L).book);','Book fresh = em.find(Book.class, 42L);\nassertTrue(fresh.editions.isEmpty());\nassertNull(em.find(Edition.class, 9L).book);']]
    ],
    quiz:['What supplies the value of book_id for this bidirectional mapping?',['The number of editions in the list','The PERSIST cascade','Edition.book'],2,'The many-to-one side owns the link. Cascading decides which objects receive the lifecycle operation.']
  },
  {
    group:'JPA', id:'jpa-queries', title:'JPQL & Fetch Joins',
    summary:'Load books with their editions and decide whether books with no editions should appear.',
    doc:spec+'a4931', options:['Inner fetch join','Left fetch join'],
    overview:'Jakarta Persistence Query Language (JPQL) describes queries using entity names and persistent attributes. A fetch join requests that an association be loaded alongside the selected entities. This matters when rendering a page would otherwise initialize a collection separately for every book, a source of the N+1 query problem.',
    mechanism:'The join type also changes which roots qualify. An inner join requires a matching edition. A left join can keep a book with an empty edition collection. Joining a collection can produce several matching rows for one root, so these queries request distinct Book results explicitly. The provider chooses how to translate the query to SQL and materialize the object graph.',
    pitfall:'Paginating a collection fetch join with setFirstResult or setMaxResults has undefined behavior in the JPA specification. Page a stable ordering of book IDs first, fetch their collections in another query and restore the requested order.',
    task:'The fixture has two books and only two edition rows, both for Orbit. Predict the root IDs and the total edition count for both join types before revealing the results.',
    term:['Fetch join','A JPQL join that requests the associated data be loaded as part of retrieving the selected entity.'],
    steps:[
      ['Catalog','db','Create a small shelf','Book 42, Orbit, has two editions. Book 43, Tide, has none. The example assumes both are in the requested ID range and the persistence context starts empty.','Use an empty context for a fetching experiment. A collection initialized by a previous operation could otherwise hide differences between fetch plans.','// Test fixture, after seeding and flushing the rows\nem.clear();\nList<Long> ids = List.of(42L, 43L);'],
      ['JPQL','book',['Require an edition','Keep books without editions'],
        ['The inner ~join fetch~ admits only books with at least one matching edition. The result type remains Book.','A ~left join fetch~ retains qualifying books even when the association has no elements. The selected result type remains Book.'],
        'The path b.editions names a mapped association. Portable JPQL does not give that fetched collection an alias or a separate join condition.',
        ['String jpql = "select distinct b from Book b "\n    + "join fetch b.editions "\n    + "where b.id in :ids order by b.id";','String jpql = "select distinct b from Book b "\n    + "left join fetch b.editions "\n    + "where b.id in :ids order by b.id";']],
      ['Execution','gears',['Two matching pairs','Two matching pairs and an empty side'],
        ['The logical join pairs Orbit with each edition. Tide has no matching pair. DISTINCT asks for one root Book for Orbit.','The logical join also retains Tide with no matching edition. DISTINCT asks for one Book per root, leaving both Orbit and Tide.'],
        'Distinct entity results do not eliminate the work of loading child rows. Large collections can still create an expensive join. Inspect generated SQL and measure actual row counts.',
        'List<Book> books = em.createQuery(jpql, Book.class)\n    .setParameter("ids", ids)\n    .getResultList();'],
      ['Results','monitor',['One book, two editions','Two books, two editions'],
        ['The list contains only Orbit. Its collection has both editions. The search page would omit Tide.','Both books appear. Orbit has two editions and Tide has a loaded empty collection.'],
        'The fetch join specifies what must be loaded. A provider may already have some data in cache, so a specific physical SQL statement count is not a portable assertion.',
        ['assertEquals(1, books.size());\nassertEquals(42L, books.get(0).id.longValue());\nassertEquals(2, books.get(0).editions.size());','assertEquals(2, books.size());\nassertEquals(2, books.get(0).editions.size());\nassertEquals(43L, books.get(1).id.longValue());\nassertTrue(books.get(1).editions.isEmpty());']]
    ],
    quiz:['Which query preserves Tide and also loads its edition collection?',['An inner join fetch','A left join fetch','An inner join fetch with DISTINCT'],1,'A left fetch join keeps a root with no matching child. DISTINCT cannot restore roots that an inner join excluded.']
  },
  {
    group:'JPA', id:'jpa-locking', title:'Optimistic Locking',
    summary:'Let two clerks reserve a copy and see how a version check catches a stale write.',
    doc:spec+'a2059', options:['Overlapping edits','Fresh second read'],
    overview:'Optimistic locking lets independent transactions read a versioned entity and checks their revisions when writing. Two clerks can both see two available copies. If each blindly saves a new count of one, one reservation is lost. A ~@Version~ field lets the provider detect that the second calculation used an outdated snapshot.',
    mechanism:'This example uses two independent resource-local entity managers, read committed isolation and a numeric version that advances by one per write. The provider can issue an update guarded by the original ID and version. A mismatch triggers an optimistic locking failure and the transaction must roll back. Exact SQL and the moment an exception surfaces depend on the provider and transaction boundary.',
    pitfall:'Never change the version yourself or retry inside a failed transaction. Start a fresh transaction, reread stock, recheck the business rule and decide whether the original operation is safe to retry. Avoid repeating an external payment or notification.',
    task:'Compare what clerk B reads before and after clerk A commits. Determine how many reservations actually succeeded in each run and whether a retry is possible.',
    term:['Optimistic locking','A concurrency control technique that checks a revision when writing and rejects changes based on a stale version.'],
    steps:[
      ['Stock','db','Start with two copies at revision 7','The existing Stock row has ID 42, quantity 2 and version 7. The application changes the quantity through a method and leaves the version to JPA.','Two independent persistence contexts are essential. Sharing one managed object between the clerks would hide the stale-snapshot problem.','@Entity\nclass Stock {\n    @Id Long id;\n    @Version long revision;\n    int copies;\n    protected Stock() {}\n    void reserve() {\n        if (copies < 1) throw new IllegalStateException();\n        copies--;\n    }\n}'],
      ['Readers','book',['Both clerks read revision 7','Only clerk A reads now'],
        ['A and B open separate transactions before either writer commits. Each context manages its own snapshot with two copies.','A reads the initial state. B waits until A commits before opening a new transaction to read stock.'],
        'These are test harness calls on application-managed entity managers. In a Spring service, a transaction manager normally handles transaction boundaries.',
        ['a.getTransaction().begin();\nb.getTransaction().begin();\nStock first = a.find(Stock.class, 42L);\nStock second = b.find(Stock.class, 42L);','a.getTransaction().begin();\nStock first = a.find(Stock.class, 42L);']],
      ['Clerk A','gears','A reserves one copy and commits','The first clerk changes two copies to one. The original revision matches the database. The successful commit leaves one copy at revision 8.','A common implementation checks the revision in the UPDATE predicate. The provider expects exactly one matching row for the versioned entity.',
        'first.reserve();\na.getTransaction().commit();\n// Database now holds copies = 1, revision = 8'],
      ['Clerk B','portal',['A stale update matches no row','A fresh read sees one copy'],
        ['B still has two copies at revision 7. Calling reserve changes that local value to one, but the database already holds revision 8. The attempted write fails the revision check.','B reads revision 8 after A commits. Reserving the remaining copy changes the local count from one to zero. The version check succeeds.'],
        'A direct JPA flush can raise OptimisticLockException. A conflict detected at commit may surface through a transaction exception. This run models detection at flush.',
        ['try {\n    second.reserve();\n    b.flush();\n    b.getTransaction().commit();\n} catch (OptimisticLockException stale) {\n    if (b.getTransaction().isActive()) b.getTransaction().rollback();\n    throw stale;\n}','b.getTransaction().begin();\nStock second = b.find(Stock.class, 42L);\nsecond.reserve();\nb.getTransaction().commit();']],
      ['Audit','scroll',['One reservation was committed','Both reservations were committed'],
        ['A separate audit sees one copy at revision 8. B can try again in a fresh transaction if the operation is safe to repeat.','A separate audit sees zero copies at revision 9. A further attempt to reserve must now fail the availability rule.'],
        'Verify committed state from a third context. After rollback, do not reuse the failed transaction’s in-memory quantity as the source of truth.',
        ['Stock saved = audit.find(Stock.class, 42L);\nassertEquals(1, saved.copies);\nassertEquals(8L, saved.revision);','Stock saved = audit.find(Stock.class, 42L);\nassertEquals(0, saved.copies);\nassertEquals(9L, saved.revision);']]
    ],
    quiz:['After a stale write fails, what should a safe retry do first?',['Increment the old revision manually','Flush the same failed transaction again','Read current stock in a fresh transaction'],2,'The old snapshot may violate the current business rule. A fresh transaction must verify availability again before trying another reservation.']
  }
]
