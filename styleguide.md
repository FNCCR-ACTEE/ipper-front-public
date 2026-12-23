### TypeScript Standards

- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

### Angular Framework Standards

- **ALWAYS use standalone components** (do NOT set `standalone: true`, it's the default)
- **Use signals for state management** instead of traditional properties
- **Use `input()` and `output()` functions** instead of `@Input()` and `@Output()` decorators
- **Use native control flow** (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- **Use `computed()` for derived state** instead of getters
- **Set `changeDetection: ChangeDetectionStrategy.OnPush`** in all `@Component` decorators
- **Always use `templateUrl`** (a `.component.html` file), never an inline `template`
- **Do NOT use `@HostBinding` and `@HostListener`** - use the `host` object instead
- **Do NOT use `ngClass`** - use `class` bindings instead
- **Do NOT use `ngStyle`** - use `style` bindings instead
- **Use `NgOptimizedImage`** for all static images (not inline base64)
- **Use `inject()` function** instead of constructor injection in services
- **Use `providedIn: 'root'`** for singleton services

### Forms (Signal Forms)

**Every new form must use Signal Forms (`@angular/forms/signals`), not
`ReactiveFormsModule`** (`FormGroup` / `FormControl` / `FormArray` / `FormBuilder`).
Reference: [domains/pdls/form/](src/app/domains/pdls/form/) (the most complete one:
conditional fields, dynamic array, async server-side validation).

**File structure** (one form = up to 3 files):

- `*.model.ts` — plain data interface (no `FormControl`) + an `EMPTY_XXX_MODEL`
  constant used as the initial value
- `*.schema.ts` — a pure `xxxFormSchema(path, context)` function that declares the
  rules. `context` is an object of `Signal`s passed in by the calling service: the
  schema itself must never call `inject()`, which keeps it testable independently of
  DI
- `*.service.ts` (`@Injectable()`, **not** `providedIn: 'root'` — feature-scoped) —
  holds the `model` (`signal()` or `linkedSignal()`), builds
  `form = form(this.model, (p) => xxxFormSchema(p, context))`, exposes `computed`
  values derived from the form state, and the `hydrate()` / `reset()` / `getPayload()`
  methods

If the form only has a single field that's already represented by an existing signal
(a store, etc.), bind `form()` directly to that signal instead of creating a model
object:

```typescript
// features/first-connection/cgu-opt-in.form.ts
readonly form = form(this._store.cguAccepted, (schema) => {
  required(schema);
  disabled(schema, ({ state }) => state.submitting());
});
```

**Building the schema** — conditional fields, cross-field validation, centralized
messages:

```typescript
export function xxxFormSchema(
  p: SchemaPathTree<XxxModel>,
  context: XxxFormSchemaContext,
): void {
  required(p.nom, { message: getMessageError('ER_002') });
  maxLength(p.nom, 50, { message: getMessageError('ER_007', { max: 50 }) });

  hidden(p.champ, ({ valueOf }) => valueOf(p.type) !== 'x');
  readonly(p.champ, () => context.readOnly());

  applyWhen(
    p.champ,
    ({ valueOf }) => valueOf(p.type) === 'x',
    (path) => forbiddenSpecialChars(path),
  );

  validate(p.dateFin, ({ value, valueOf }) => {
    const fin = value();
    const debut = valueOf(p.dateDebut);
    return fin && debut && fin < debut
      ? { kind: 'dateOrder', message: getMessageError('ER_015') }
      : null;
  });
}
```

- Always use `getMessageError('ER_xxx', { ... })` for error messages
  (`shared/tools/error-messages.ts`) — never a hardcoded string; reuse an existing
  `ER_xxx` code before creating a new one
- **Always pass `message` in the options of a native Angular validator**
  (`required`, `min`, `max`, `maxLength`, `pattern`, `email`, …): without it, the
  error carried by the field has no usable message. A custom validator written with
  `validate(path, (ctx) => ...)` already returns its own `message` in the object it
  returns, so it doesn't need this treatment
- Reusable validators: put them in `shared/tools/signal-validators.ts` (synchronous)
  or `shared/tools/signal-async-validators.ts` (async, see below), not inline in the
  schema itself as soon as they're used by more than one form
- To replace a `FormArray` (a dynamic array of structured items), use
  `applyEach(path.items, schema<ItemType>((item) => { ... }))` — nestable for
  sub-arrays (see `distribution.items[].batiments[]` in `pdl-form.schema.ts`)
- For asynchronous validation (server-side check), use `validateHttp` /
  `validateAsync` preceded by `debounce(path, ms)`, like `pdlIdentifierCheck` in
  `shared/tools/signal-async-validators.ts` — **memoize the request** (return the
  same reference as long as its parameters haven't changed) so the call isn't
  re-triggered on every keystroke

**Template**:

- `<form [formRoot]="form">` on the root element — import `FormRoot` from
  `@angular/forms/signals` in the component's `imports`
- `[formField]="form.xxx"` on design-system components that support it
  (`actee-input`, `actee-select-input`, `actee-switch-button-group`, …) — import
  `FormField` from `@angular/forms/signals`
- Read a field's state via `form.xxx()`: `.value()`, `.errors()`, `.pending()`,
  `.dirty()`, `.touched()`, `.valid()` / `.invalid()`, `.required()`, `.hidden()`,
  `.readonly()`
- Conditionally hide a field with `@if (!form.xxx().hidden()) { ... }`, never with CSS
- Error display convention: always `f.errors()[0].message` directly in the template
  (a single error at a time, after interaction, not while an async check is pending)
  — don't go through a `hasError()` helper or a component-side `getErrorMessage()`
  function, the message must already be carried by the error itself (decided once in
  the schema, see above):
  ```html
  @let f = form.xxx();
  @if (!f.pending() && (f.dirty() || f.touched()) && f.errors().length) {
    <actee-error-message>{{ f.errors()[0].message }}</actee-error-message>
  }
  ```

**Submission**: use `submit(form, { action: async () => { ... } })` from
`@angular/forms/signals` instead of checking `.valid()` by hand — `submit()` marks
every field as touched and exposes `state.submitting()` to disable the button while
the call is in flight (see `features/consentements/consentements.facade.ts`).

**No longer to be used for a new form**: `FormGroup`, `FormControl`, `FormArray`,
`FormBuilder`, `ReactiveFormsModule`, and
`BaseModalFormService` (`shared/services/base-modal-form.service.ts` — a
`FormGroup`-based abstraction kept only for the existing code not yet migrated).

### Project generic guidelines

- **Do NOT prefix computed methods by 'computed'**
- **Use css tokens from spacing-tokens.less file** for every spacing-related CSS properties (margin, padding, gap)
- **Use sizing tokens (when possible) from size-tokens.less file** for size (width & height)
- **Use text mixins from text-styles.less** and never set font-weight or font-size for texts
- **Prefer using host component property** for biding, in preference than @HostListener or @HostBinding for example
- **Prefer using ComponentFixtureAutoDetect for testing components** with fixture.whenStable() instead of
  fixture.detectChanges()
- **Use `inputBinding()` for setting component inputs in tests**:
  ```typescript
  fixture = TestBed.createComponent(MyComponent, {
    bindings: [
      inputBinding('inputName', () => value),
      inputBinding('anotherInput', () => true),
    ]
  });
  ```
- **When giving string of number** to a component input, do not use [attribute]="'test'"
  but prefer using attribute="test"
- **Buttons: use the `acteeButton` directive on a native `<button>`**, not the
  `<actee-button>` component. This keeps native semantics (`type="submit"`,
  keyboard form submission, a real `disabled`) and one fewer DOM node. Same inputs:
  `variant`, `size`, `iconOnly`, `loading`, `disabled`.
  ```html
  <button
    acteeButton
    type="submit"
    variant="primary"
    size="medium"
    [disabled]="form().invalid()"
  >
    Valider
  </button>
  ```
- **Tooltip on a disableable button: put it on a wrapping `<span>`**, never on the
  `<button>` itself. A disabled native `<button>` doesn't fire mouse events:
  `acteeTooltip` listens for `mouseenter` on its host, so the tooltip would never show
  in the exact state it's meant to explain (missing permissions, blocked action).
  Special case for the `acteeButton` directive: with the old `<actee-button>`, the
  tooltip was carried by the component's host, which is never disabled.
  ```html
  <span [acteeTooltip]="NO_PERMISSION_MESSAGE" [acteeTooltipDisabled]="canWrite()">
    <button acteeButton [disabled]="!canWrite()" (click)="edit()">Modifier</button>
  </span>
  ```
- **Icon inside a button: let it inherit `currentColor`**. A forced color
  (`--icon-error` on a trash icon, for example) stays vivid even when the button is
  disabled. If the color is essential, also handle the disabled state with
  `--text-disabled`, the token the design system uses for the label.
- **Don't re-implement existing formatting**: `ConsommationVolumePipe` for volumes,
  `formatShortDate` (DD/MM/YYYY) and `formatPeriodLabel` ("décembre 2025") from
  [tools.ts](src/app/shared/tools/tools.ts).

### State Management with Signals

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

#### Stores — Domain → Feature → UI flow

See [architecture.md](architecture.md) for the full detail. Three layers, a single
direction of dependency:

```
Domain (source of truth)
   ↓
Feature (derived store + facade)
   ↓
UI (components)
```

**Domain store** (`domains/*/*.store.ts`, `signalStore` + `providedIn: 'root'`):

- the only layer allowed to **mutate** business state
- fetches its data via `withEntityResources` wired to resources defined in
  `{domain_name}.api.ts` — never a direct HTTP call inside the store
- declares its writes (POST/PATCH/DELETE) via `withMutations` + `httpMutation`, also
  defined in `{domain_name}.api.ts`
- contains no business scenario (that's the role of a domain use-case, testable
  without Angular, which modifies the store but never depends on another use-case)

**Derived / feature store** (`features/*/*.store.ts`, `signalStore` **without**
`providedIn: 'root'`):

- a **read-only ViewModel**: only exposes `computed` values that adapt or aggregate
  one or more domain stores
- **never mutates business state** — no mutation, no API, no HTTP call

```typescript
export const SitePdlStore = signalStore(
  withComputed((store, siteStore = inject(SiteStore)) => ({
    rows: computed(() =>
      siteStore.pdls()
        .filter((p) => p.active)
        .map((p) => ({ id: p.id, name: p.label })),
    ),
  })),
);
```

**Facade** (`features/*/*.facade.ts`) — the single entry point for the UI:

- exposes the derived store's data and UI intentions (`load()`, `edit(id)`, …)
- every mutation goes through the domain store, never directly on the derived store
- no UI dependency, testable without Angular

**UI**: a component talks **only to the facade** — never directly to a store (domain
or derived), a use-case, or a business service.

**Pages** (`pages/*.page.ts`): no business logic, only composing features + layout
(+ a route `title` for the browser tab and accessibility).

#### Reactivity & asynchronous calls

- No `Observable` exposed to the UI: reactivity goes exclusively through Signals
- No manual `subscribe()`, no `async` pipe in components
- GET calls go through resources (`withEntityResources`), POST/PATCH/DELETE through
  `HttpMutationRequest` (`withMutations`) — a Promise must never be stored in state,
  the store stays purely declarative
- Never read `xxxResource.value()` without a `hasValue()` guard: `value()` throws as soon
  as the call fails (404, 422, network), and a throw inside a `computed`, an `effect` or a
  template freezes change detection. A `defaultValue` does not protect: `value()` still
  throws in error state. `withEntityResources` and `withResource` already handle the
  error.

  ```ts
  // ❌ throws when the resource is in error
  items: computed(() => store._itemsResource.value()),

  // ✅ falls back to an empty value suited to the consumer
  items: computed(() =>
    store._itemsResource.hasValue() ? store._itemsResource.value() : [],
  ),
  ```

#### Golden rules (non-negotiable)

- The domain is the only source of truth
- Every mutation goes through a domain store
- Derived (feature) stores are read-only
- The UI only talks to a facade
- Pages contain no business logic
- Start simple (facade); extract a use-case only when complexity requires it — no
  speculative over-engineering
