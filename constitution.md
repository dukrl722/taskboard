
<!--
Sync Impact Report
==================
Version change: 1.14.0 -> 1.15.0
Rationale: new "Automated Quality Gates" section lists the tools that enforce
code quality (Pint, Rector, Larastan, Pest arch tests, oxfmt, oxlint, tsc),
their config files and where they run (pre-commit, pre-push, CI). Technology
Stack corrected: frontend uses oxfmt/oxlint (Vite+), not ESLint/Prettier, and
now lists Rector, Larastan and Pest arch tests. Development Workflow
Format/Verify steps run every gate. Rules enforced by a gate MUST NOT be
re-argued in review; new rules SHOULD become a gate when a tool can check them.

1.13.0 -> 1.14.0
Rationale: II. Feature Tests by Default gains "Test Layout" (test files mirror
the `app/` path of the class they cover: Http/Controllers, Http/Middleware,
Jobs, ...).
Also: Test Practices forbids `new Job()->handle()` in tests; jobs run
through `SomeJob::dispatch()` (testing queue is sync).

1.12.0 -> 1.13.0
Rationale: II. Test Quality expanded: ban tests of fixed values and
configuration (frontend strings, queue priority, job tries/backoff, test
parameters), tests of the test suite itself, type/shape/existence checks,
unit tests without project code and unit tests duplicating a feature test.
New "Test Practices": fake Queue/Notification/Mail, dispatch jobs, factories
per test instead of seeding, helpers in tests/Pest.php only when global.
New "Browser Tests": journeys and interactive components only, factories and
testing database, no fixed waits or retry-to-green.
Also: feature tests assert behavior and structure, never user-facing text;
the wording a user reads is verified in a browser test of the flow.

1.10.0 -> 1.12.0
Rationale: I. Laravel Best Practices expanded with "RESTful Routes": routes
MUST model resources and state changes as resources (e.g. POST
.../deactivation and POST .../reactivation, not DELETE .../deactivation),
one single-action controller per resource using only the 7 resource method
names. Motivated by WDS-125 reactivation endpoint rework.
Also: Actions have a single responsibility, exposed through one public
handle() method. A second public entry point (e.g.
EndImpersonation::signOut() next to handle(), called directly by a
middleware) becomes its own Action, composed via constructor injection.

1.9.0 -> 1.10.0
Rationale: I. Laravel Best Practices expanded: Form Requests hold only
authorization, rules, messages, input normalization and an optional
toData(); domain queries and helpers move to Actions.

Version change: 1.8.0 -> 1.9.0
Rationale: II. Feature Tests by Default gains a rule: tests that compare or
assert dates/times MUST call Pest's `freezeTime()` so `now()` stays fixed
(avoids second-boundary flakes like `13:36:15` vs `13:36:16`).

1.7.0 -> 1.8.0
Rationale: New principle IX. Area Access: every `App\Enums\Area` case MUST
appear in Setup -> Company roles, and every page/route of the area MUST be
guarded by the `area:<area>` middleware.

1.6.0 -> 1.7.0
Rationale: Development Workflow gains "Spec Artifacts": every feature's spec
folder is named after its branch (specs/<branch type>-<jira code>, e.g.
specs/feature-WDS-35, specs/bugfix-WDS-1), and work done on sub-branches is
squashed into the single set of files of the parent branch's folder.

1.5.0 -> 1.6.0
Also: scope now includes CSS; file-header/provenance/"do not edit" banners
(e.g. ws-tokens.css) are explicitly banned.
Rationale: VIII. Comment Discipline tightened: inline comments default to
none; a one-line "why" no longer suffices. Banned: comments explaining
framework/container internals or restating what the next line's guard does
(e.g. "bind(), not instance(): Fortify resolves...", "Impersonation swaps
the request user..."). Such context belongs in the commit/PR or a test.

1.4.0 -> 1.5.0
Rationale: II. Feature Tests by Default expanded with "Test Quality": ban
low-value tests that assert framework behavior, echo fixtures, or need
test-only hacks. Examples taken from the removed SignInRoutingTest,
SessionTimeoutTest and OtherSessionsTest.

1.3.0 -> 1.4.0
Rationale: V. Backend Code Hygiene expanded: Eloquent queries MUST start
with Model::query() instead of static forwarding (User::where).

1.2.0 -> 1.3.0
Rationale: II. Feature Tests by Default expanded: tests MUST NOT run
without .env.testing (prevents RefreshDatabase wiping the dev database).

1.1.0 -> 1.2.0
Rationale: V. Backend Code Hygiene expanded: no magic HTTP status codes,
use Symfony\Component\HttpFoundation\Response constants.

1.0.0 -> 1.1.0: Added VIII. Comment Discipline (no AI-style comment blocks in
PHP/TS/JS; type-bearing PHPDoc tags kept). Project-specific, not in the
shared template.

Previous: (none) -> 1.0.0
Rationale: First complete ratification. Prior file was a partial draft (no
Governance section, no version line, principles III/IV missing/blank).
Filled remaining placeholders and folded in patterns from the JRM-264 Sonar
remediation (176 issues fixed across backend + frontend, see
workspace/JRM-264/Plan.md). The Inertia + React principle (IV) matches the
shared `inertia_react` conditional block added to
.ds/templates/constitution-laravel.md so future `ds update` runs stay
in sync with this project's copy.

Modified principles:
- I. Laravel Best Practices (unchanged)
- II. Feature Tests by Default (unchanged)

Added sections:
- IV. Inertia + React Code Quality — NEW (shared template block)
- V. Backend Code Hygiene — NEW (project-specific, not in shared template)
- Governance — NEW (was empty placeholder)

Renumbered: Simplicity V -> VI, Observability VI -> VII (to make room for
the two additions above)

Removed sections: none

Templates requiring updates:
- .ds/templates/constitution-laravel.md — updated (added [CONDITIONAL:inertia_react]
  blocks for principle IV, Technology Stack, and Development Workflow)
- .ds/templates/plan-template.md — reviewed, no changes needed
- .ds/templates/spec-template.md — reviewed, no changes needed
- .ds/templates/tasks-template.md — reviewed, no changes needed
- .ds/templates/commands/*.md — reviewed, no stale references found

Follow-up TODOs: none
-->

# Base Inertia React Constitution

## Core Principles

### I. Laravel Best Practices

All code MUST follow Laravel framework conventions and best practices.
This includes but is not limited to:

- Use Artisan generators (`php artisan make:*`) to create files
- Follow Eloquent conventions for models, relationships, and query scoping
- Use Form Requests for validation, Policies for authorization
- Form Requests contain only authorization, validation rules and messages,
  input normalization (`prepareForValidation`) and at most one `toData()`
  that maps validated input to a DTO. Queries for domain decisions
  (duplicates, conflicts, eligibility) and domain helpers belong in
  Actions called from the controller. Conditional rules may read the
  bound model but MUST NOT query other records
- Actions have a single responsibility: one public `handle()` method that
  performs one operation (private helpers are fine). If another class
  needs a different operation from an Action (e.g. a `signOut()` next to
  `handle()`), extract it into its own Action and inject it where needed
- Prefer named routes and the `route()` helper for URL generation
- Use Eloquent API Resources for API responses
- Run `vendor/bin/pint --dirty --format agent` after modifying PHP files
- The `/laravel-best-practices` skill MUST be activated for every PHP code change

#### RESTful Routes

Routes MUST follow REST conventions: URLs name resources (nouns), HTTP
methods carry the action, and controller methods use the standard resource
names (`index`, `create`, `store`, `show`, `edit`, `update`, `destroy`).

- Use plural nouns for collections and route-model binding for members:
  `/companies`, `/companies/{company}`. No verbs in paths
  (`/companies/{company}/deactivate` is wrong)
- Map methods to intent: `GET` reads (never mutates), `POST` creates,
  `PUT`/`PATCH` updates, `DELETE` removes the resource named by the URL
- Model a state change as its own sub-resource created with `POST`, not a
  `DELETE` on the opposite state: deactivate is `POST /x/{x}/deactivation`,
  reactivate is `POST /x/{x}/reactivation`. `DELETE` is only for removing
  the addressed resource itself
- Give each such sub-resource its own single-action controller
  (`CompanyDeactivationController@store`,
  `CompanyReactivationController@store`) instead of piling extra methods
  onto one controller. Do not invent non-standard method names; extract a
  new resource controller instead
- Route names follow `{prefix}.{resource}.{method}`
  (`admin.companies.reactivation.store`)
- State-changing routes MUST NOT use `GET`

### II. Feature Tests by Default

Every code change MUST include feature tests written with Pest.
Factories MUST exist for every Eloquent model in the application.

- Feature tests are the default test type; unit tests are used only when
  testing isolated logic with no framework dependencies
- Use `php artisan make:test --pest` to create tests
- Factories MUST use realistic fake data and define states for common scenarios
- Tests MUST run green before any code is considered complete
- Use `RefreshDatabase` trait in feature tests
- Red-Green-Refactor: write failing tests first, then implement
- Any test that creates, compares or asserts a date/time derived from `now()`
  (`now()->subDay()`, `toIso8601String()`, `isToday()`, timestamps) MUST call
  Pest's `freezeTime()` (`use function Pest\Laravel\freezeTime;`) first, in the
  test or its `beforeEach`. The real clock ticks between arrange and assert and
  causes flaky off-by-one-second failures
- Tests MUST NEVER run without a `.env.testing` file present. `RefreshDatabase`
  wipes the configured database, so without it tests can hit the
  development database and destroy data. Before running any test command
  (`php artisan test`, `vendor/bin/pest`), verify `.env.testing` exists
  and points to a dedicated test database. If it is missing or looks
  wrong, STOP and ask the user; never create it, fall back to `.env`, or
  override DB variables on the command line to work around it

#### Test Quality

Coverage is measured in behavior protected, not tests written. A test MUST
fail if the application code it targets breaks. Do NOT write a test when any
of these apply:

- **It verifies framework or package behavior.** Fortify login and
  throttling, the `auth` middleware, `AuthenticateSession`, CSRF handling,
  password broker flows. Test only the project's own code on top of them
  (custom actions, policies, rules, controllers)
- **It needs a test-only hack to run.** Throwaway routes registered in
  `beforeEach` just to throw an exception (`/_expired-form` throwing
  `TokenMismatchException`), `auth()->forgetGuards()` to fake a second
  request, or manually driving a broker with a hand-built token. If the
  scenario cannot be reached through a real route and request, it is not
  testable at this level: skip it
- **It asserts what the test itself arranged.** Seeding a flash/session
  value with `withSession()` and then asserting the Inertia prop returns that
  same value proves nothing
- **It asserts the negative default.** "Session stays signed in while nothing
  changed", "keeps the default 419 response", "keeps the current session".
  The framework doing nothing is not behavior to protect
- **It pins copy or wiring, not behavior.** Exact message strings, redirect
  target names, status code constants, or `assertRedirect(route('home'))` for
  a route whose only job is to redirect
- **It is a scenario matrix on one trivial rule.** Several tests, shared
  helpers (`signIn()`, `signedInUser()`) and loops that all exercise one
  framework-provided path
- **It asserts a fixed value or configuration.** Constants and enum
  values, queue names and priorities, a job's `$tries`, `$backoff`,
  `$timeout` or `$queue`, config and route values, test parameters echoed
  back, and fixed frontend strings, class names or props. These change by
  editing one line and say nothing about behavior. Test what the job or
  component does, not how it is configured
- **It pins user-facing text in a feature test.** A feature test MUST assert
  behavior and structure only: keys, state, status, ids, counts, database
  effects (`assertSessionHasErrors('email')`, `assertSessionHas('status')`,
  `->has('users.0.statusDetail')`). It MUST NOT assert a sentence or label
  the user reads: validation, flash and toast messages, status details,
  display labels, formatted values. That wording is verified once, in a
  browser test of the flow (see Browser Tests), one visible-text assertion
  per message that matters. Do not add a literal message to a feature test
  and do not add a browser test only to hold a string no one reads
- **It tests the test suite itself.** Tests of a guardrail scanner, of
  Pest/PHPUnit configuration, of test helpers, datasets of "bad sample"
  strings fed to a checker, or tests that read other test files. A
  suite-wide check MUST be a plain script or one scan with no tests of its
  own: prove it once by running it on a real violation, then delete the
  sample. Meta tests only pass when they mirror the checker's own code
- **It is a type, shape or existence check.** Asserting a return type,
  that a class, method or property exists, or a model's `$fillable` /
  `$casts`. The compiler, PHPStan and the feature that uses it already
  prove this
- **It is a unit test with no project code.** A `tests/Unit` file that
  touches no `App\` symbol only tests PHP or a vendor package
- **It repeats what a feature test already proves.** If an HTTP test
  covers the behavior end to end, do not add a unit test of the same rule

Before adding a test, answer: *which line of project code, if deleted, makes
this test fail?* If the answer is "none, only vendor code", do not add it.
One focused test per project-owned behavior beats a file of cross-cutting
auth scenarios. Prefer fewer tests that guard real logic, authorization
boundaries, and data changes. Never add tests only to raise the test count
or to "document" framework behavior.

#### Test Practices

When a test is justified, write it this way:

- **Fake what leaves the application.** `Queue::fake()`, `Notification::fake()`,
  `Mail::fake()`, `Event::fake()`, `Http::fake()`, `Storage::fake()`. Assert
  the effect (`assertPushed`, `assertSentTo`, `assertDispatched`), never
  the internals of the fake
- **Trigger jobs through `SomeJob::dispatch(...)`**, the way the application
  does. `.env.testing` and `.env.ci` keep `QUEUE_CONNECTION=sync`, so the job
  runs inline and the test asserts its effect (database, notifications).
  NEVER write `new SomeJob(...)->handle()`, `app(SomeJob::class)->handle()` or
  `dispatch_sync(new SomeJob(...))` in a test: they skip the dispatch path
  (queue, middleware such as `WithoutOverlapping`, `$tries`, failure
  handling), so the test passes while the real dispatch is broken. Use
  `Queue::fake()` only to assert that something else dispatches the job. A job
  whose `handle()` holds logic worth isolating moves that logic into an
  Action or support class, and that class is tested directly
- **Create data with factories inside the test that needs it**, only the
  records that test reads. Do not seed the database with many records and
  do not share a large dataset across tests. Use factory states over
  hand-set attributes
- **Keep helpers local.** A function goes into `tests/Pest.php` only when
  many test files use it. Otherwise keep it in the test file that needs it
- One behavior per test, named after the result and the condition. No loops
  or datasets that multiply one trivial rule
- Never commit `->skip()`, `->todo()` or `->flaky()`, and never write a
  test with no assertion. Fix the cause or delete the test

#### Test Layout

Feature test files mirror the `app/` path of the class they cover, so a
reader finds the test from the code and the code from the test:

- Controller tests: `tests/Feature/Http/Controllers/` (same sub-folders as
  `app/Http/Controllers/`, e.g. `Http/Controllers/Setup/VenuesControllerTest.php`)
- Middleware tests: `tests/Feature/Http/Middleware/`
- Form Request tests: `tests/Feature/Http/Requests/`
- Jobs: `tests/Feature/Jobs/`; Actions: `tests/Feature/Actions/`; Policies:
  `tests/Feature/Policies/`; Models: `tests/Feature/Models/`; Notifications:
  `tests/Feature/Notifications/`; Console commands: `tests/Feature/Console/`
- A journey that crosses several classes (an invitation flow, impersonation)
  has no single `app/` path. Put it in a folder named after the area
  (`tests/Feature/Admin/`, `tests/Feature/Setup/`), not at the `tests/Feature`
  root
- Test the class where its behavior lives: a middleware rule belongs in
  `Http/Middleware`, even when the test reaches it through a controller route
- New and moved test files follow this layout. Do not leave new files at the
  `tests/Feature` root

#### Browser Tests

Browser tests (Pest + Playwright, `tests/Browser`, run with
`composer test:browser`) guard that real screens render and work end to end.

- **Cover journeys and interactive UI only.** A key user journey (sign in,
  create a company, complete setup, invite a user, impersonate) or a shared
  component's behavior (dialog opens and closes, menu navigates, theme
  switches). Anything reachable by an HTTP request, validation, permission
  matrices and data rules belong in a feature test
- **One journey or one component behavior per test**, named after what the
  user does. Group files in folders by area like `tests/Feature`
- **Data from factories inside the test, testing database only.** Never a
  development or real database, never an external service (fake
  notifications and mail)
- **Assert what the user sees or what changed**: path, heading, the visible
  result, the database effect, `assertNoJavaScriptErrors()`. One
  visible-text `assertSee` per message that matters (validation, flash,
  toast, display label); not class names or props. Feature tests still never
  pin copy
- **Select by `data-test` attribute or visible text**, never CSS classes
- **Never wait a fixed time and never retry until green.** Use the plugin's
  auto-waiting assertions. A flaky browser test is fixed or deleted
- A change to a covered screen or component updates its browser test in the
  same PR. Do not add a browser test for a screen that has no interaction

### IV. Inertia + React Code Quality

All React/TypeScript code MUST follow these conventions.

- Component props MUST be marked `readonly`. Inline destructured object
  types get `readonly` per field; imported/reference prop types are wrapped
  in `Readonly<...>` at the point of use
- Context provider `value` objects MUST be memoized with `useMemo`, and any
  setter/callback included in that value MUST be wrapped in `useCallback`,
  so consumers don't re-render on every parent render
- Never use the array index as a React list `key`. Use a stable, unique
  field from the item; if no single field is unique, use a composite key
  (e.g. `` `${item.label}-${i}` ``) rather than the index alone

#### Prefer Native HTML Elements Over Custom Interactivity

- Never attach `onClick`/`onKeyDown` handlers to a non-interactive element
  (`div`, `ul`, `span`) without a recognized interactive ARIA role
  (`role="button"`/`role="menu"` + `tabIndex` + a matching keyboard
  handler). Prefer replacing the element with a native interactive one
  (`button`) when there is no other reason for it to be a `div`
- Anchor tags (`<a>`) without an `href` are not keyboard accessible — use
  `<button type="button">` for actions that don't navigate
- Heading elements (`h1`-`h6`) MUST render `children` explicitly rather
  than only through a `{...props}` spread, so static accessibility
  analysis can verify they have content
- Avoid positive `tabIndex` values — rely on natural DOM order instead

#### Browser Globals and Imports

- Prefer `globalThis` over `window`, and `globalThis.window` for the
  `typeof window === 'undefined'` guard pattern, for cross-realm safety
- Merge duplicate imports from the same module into a single import
  statement
- Remove unused function parameters and props instead of leaving them as
  dead API surface

### V. Backend Code Hygiene

Backend PHP code MUST avoid dead weight and duplication:

- Do not override a parent method (e.g. a Service Provider's `boot()`, a
  Middleware's `version()`) if the override only calls `parent::method()`
  with no added logic — delete it and let inheritance handle it
- Do not leave commented-out dead code in committed files
- Every Form Request MUST extend `Illuminate\Foundation\Http\FormRequest`
  directly. Never extend another Form Request (e.g. `UpdateXRequest extends
  StoreXRequest`), and do not share rules through hook methods or
  `parent::rules()`. Write each request standalone, even when `Store` and
  `Update` rules overlap — duplication across requests is accepted here
  (see §VI)
- Do not share Form Request code through traits or concerns (e.g.
  `Setup/Concerns/ValidatesXFields`). `rules()`, `messages()`,
  `prepareForValidation()` and their private helpers live in each request
  class, even when another request repeats them (see §VI). Shared traits
  are not a reuse mechanism here
- Validation logic that needs a query or more than a rule string MUST be a
  custom rule class in `app/Rules` (`php artisan make:rule`, implementing
  `ValidationRule`), not a private closure method on a Form Request. Pass
  what the rule needs (e.g. a company id) through its constructor; it must
  not read the request
- Always start Eloquent queries with `Model::query()`; never call query
  builder methods statically on the model (`User::query()->where(...)`,
  not `User::where(...)`; same for `find`, `create`, `with`, `latest`,
  `count`, etc.). Static model methods that are not query-builder
  forwarding (e.g. `Model::factory()`, `Model::unguard()`) are fine
- Never use magic HTTP status codes (`404`, `403`, `422`, ...). Use the
  `Symfony\Component\HttpFoundation\Response` constants (e.g.
  `Response::HTTP_NOT_FOUND`) in controllers, middleware, exceptions
  (`abort()`), responses, and tests (`assertStatus()`)
- Always simplify fully qualified class names (FQN): add a `use` import at
  the top of the file and reference the short class name in code,
  docblocks, and attributes (e.g. `User`, not `\App\Models\User`). Inline
  FQNs are allowed only to resolve a name collision, and then prefer a
  `use ... as Alias` import
- Extract duplicated literals (e.g. a route path string repeated across
  a route file) into a shared constant or variable — but avoid top-level
  PHP `const` in files that get re-included multiple times during a
  request lifecycle (e.g. route files reloaded per-test); use a local
  variable passed via closure `use (...)` instead

### VI. Simplicity

Favor the simplest solution that meets current requirements.
Do not build for hypothetical future needs.

- YAGNI: do not add features, abstractions, or configurability beyond
  what is explicitly required
- Three similar lines of code are better than a premature abstraction
- Do not create helpers, utilities, or wrappers for one-time operations
- Stick to existing directory structure; do not create new base folders
  without approval
- Do not change application dependencies without approval
- Prefer editing existing files over creating new ones

### VII. Observability

The application MUST provide meaningful visibility into its behavior
for debugging and monitoring.

- Use structured logging with appropriate log levels
- Meaningful error messages that identify the problem and context
- Use Laravel's built-in exception handling; do not swallow exceptions
  silently
- Prefer actionable log entries over verbose noise

### VIII. Comment Discipline

Code MUST NOT carry verbose, AI-style commentary. This applies to PHP,
TypeScript, JavaScript/React, and CSS files alike.

- Keep PHPDoc blocks that carry type information: `@param`, `@return`,
  `@var`, `@throws`, `@property`, array shapes, and generics. Keep them
  to the tags — no prose restating what the signature already says
- Do not add multi-line or banner comment blocks, file headers, section
  dividers, or step-by-step narration of what the code does
- Do not add provenance, "generated from", "imported from", or "do not
  edit" banners at the top of a file. That belongs in the commit or README
- Do not add docblocks or JSDoc that only paraphrase the method,
  component, or hook name (e.g. "Handles the submit event")
- Default to NO inline comments. Make code self-explanatory with naming
  or an extracted, well-named method instead
- An inline comment is allowed only when ALL hold: it is one line, it
  records a hidden constraint or workaround that cannot be expressed in
  code, and it is not framework/container behavior or the reason a
  guard/branch exists. Explain those in the commit or PR description, or
  pin them with a test
- Never narrate why a specific API was chosen over another (e.g. "bind(),
  not instance(): ...") or why a branch exists (e.g. "X swaps the request
  user, so ...")
- Do not add comments to explain the change itself ("added for X",
  "now uses Y") — that belongs in the commit or PR description
- When touching a file, remove AI-generated comment blocks that violate
  this principle in the lines you modify

### IX. Area Access

Every product area (a case of `App\Enums\Area`: Leads, Projects, Team,
Setup, Finance, ...) is gated by company roles.

- A new `Area` case MUST appear in Setup -> Company roles, so a role can
  enable or disable it (`Role::$areas`, the roles page checkboxes, the
  `UpdateRoleRequest` validation and any seeded default roles)
- Every page and route of an area MUST be protected by the
  `area:<area>` route middleware (`EnsureAreaAccess`), which checks that
  the user's role in the current company enables the area. Hiding the
  navigation item is not authorization
- Controllers inside an area that act on a model MUST additionally
  authorize that model through its own policy
- Tests MUST cover that a role without the area is denied and a role with
  it is allowed

## Technology Stack

This application is built on the following non-negotiable stack:

- **Runtime**: PHP, Laravel
- **UI**: Inertia.js, React, TypeScript
- **Testing**: Pest
- **Code Quality**: Laravel Pint, Rector, Larastan (PHPStan), Pest arch tests
- **Frontend Code Quality**: oxfmt, oxlint (via Vite+), TypeScript compiler

Changes to this stack require explicit approval.

## Automated Quality Gates

Tools enforce style and structure. Generated code MUST pass every gate
below; do not hand-argue a rule a tool already checks, and do not disable,
baseline or loosen a gate to make code pass without approval.

| Gate | Command | Config | What it enforces |
|------|---------|--------|------------------|
| Pint | `vendor/bin/pint --dirty --format agent` | `pint.json` | PER preset, `declare(strict_types = 1)`, short arrays, ordered/unused imports, FQN to `use`, trailing commas, blank line before `return`/`if`/`foreach`/`try`/`throw` |
| Rector | `vendor/bin/rector --dry-run` | `rector.php` | PHP 8.5 syntax, dead code, code quality sets, Laravel set. Run `vendor/bin/rector` to apply |
| Larastan | `vendor/bin/phpstan analyse` | `phpstan.neon` | Level 7 over `app/`, `config/`, `database/`, `routes/`, `bootstrap/app.php`. Type everything; no baseline growth |
| Arch tests | `php artisan test --compact tests/Unit/ArchTest.php` | `tests/Unit/ArchTest.php` | No debug calls (`dd`, `dump`, `ray`, `exit`), `env()` only in `config/`, Models do not use `Http`, Actions do not use Controllers, no controller-to-controller calls, `Controller` suffix, Middleware has `handle` |
| oxfmt | `pnpm run format` | `vite.config.ts` (`fmt`) | No semicolons, single quotes, 4 spaces, width 120, sorted imports, sorted Tailwind classes. `components/ui/*` is ignored |
| oxlint | `pnpm run lint` | `vite.config.ts` (`lint`) | Correctness rules, react, jsx-a11y, import, unicorn, 1tbs braces, `curly: all`, blank lines around control flow, top-level `import type`, `prefer-const`, `no-var` |
| TypeScript | `pnpm run types:check` | `tsconfig.json` | Strict compile, no emit |

Where they run:

- **pre-commit** (`.husky/pre-commit`): Pint on staged PHP, `pnpm format` and
  `pnpm lint` on staged JS/TS
- **pre-push** (`.husky/pre-push`): Pint, Larastan, Rector, oxfmt, oxlint,
  TypeScript, then the test suite
- **CI** (`bitbucket-pipelines.yml`): the same gates plus sharded Pest. A red
  gate blocks merge

Rules:

- A rule in this constitution that a tool can check SHOULD become a gate
  (a Pint/Rector/oxlint rule or a Pest `arch()` test), not stay prose. Add
  the gate in the same PR that adds the rule, and list it in the table above
- New architecture boundaries (a new layer, a naming convention, a banned
  dependency) get an `arch()` expectation in `tests/Unit/ArchTest.php`
- Arch tests assert project structure only. Principle II still bans tests of
  fixed values, framework behavior and the test suite itself
- Suppressions (`@phpstan-ignore`, `// oxlint-disable`, `@rector-skip`) need
  a specific rule id and a reason in the PR. Blanket ignores are not allowed
- Do not edit generated or ignored paths (`resources/js/actions/**`,
  `resources/js/routes/**`, `resources/js/wayfinder/**`,
  `resources/js/components/ui/*`); regenerate with Wayfinder or the UI
  tooling instead

## Development Workflow

Every feature or bug fix MUST follow this workflow:

1. **Understand** — Read existing code and sibling files before modifying
2. **Test first** — Write failing Pest feature tests (backend changes);
   confirm `.env.testing` exists before running them (Principle II)
3. **Implement** — Write the minimal code to make tests pass
4. **UI** — Build interface with Inertia + React, following Principle IV
5. **Format** — Run `vendor/bin/pint --dirty --format agent`
   and `pnpm run format` for frontend changes
6. **Verify** — Run `php artisan test --compact` on affected tests,
   `vendor/bin/phpstan analyse` and `vendor/bin/rector --dry-run` for PHP
   changes, and `pnpm run types:check` and `pnpm run lint` for frontend
   changes (see Automated Quality Gates)
7. **Review** — Ensure no unnecessary complexity was introduced

### Spec Artifacts

All spec artifacts live in `specs/<branch type>-<jira code>/`: the branch name
with the slash replaced by a hyphen, e.g. `feature/WDS-35` ->
`specs/feature-WDS-35`, `bugfix/WDS-1` -> `specs/bugfix-WDS-1`. The Jira code
keeps its case; bare `specs/WDS-35` is not allowed.

Work done on sub-branches MUST NOT leave one folder or file set per
sub-branch. Squash it into the single set of files (`spec.md`, `plan.md`,
`tasks.md`, ...) of the parent branch's folder before merging.

## Governance

The Constitution supersedes all other project practices and conventions.
Amendments require:

1. Explicit documentation of the change and its rationale (recorded in the
   Sync Impact Report at the top of this file)
2. A semantic version bump following these rules:
    - **MAJOR**: backward-incompatible governance/principle removals or
      redefinitions
    - **MINOR**: a new principle or materially expanded guidance added
    - **PATCH**: wording clarifications, typo fixes, non-semantic edits
3. Propagation check across `.ds/templates/` (plan, spec, tasks, commands)
   to ensure no template contradicts the amended principles

All code changes MUST be evaluated for compliance with this Constitution.
Complexity that appears to violate the Simplicity principle MUST be
explicitly justified in the plan or PR description. Use `CLAUDE.md` for
day-to-day runtime development guidance that complements (but does not
override) this Constitution.

**Version**: 1.15.0 | **Ratified**: 2026-07-13 | **Last Amended**: 2026-12-10
