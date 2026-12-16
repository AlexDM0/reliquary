# @reliquary/agentic-lint

An [oxlint](https://oxc.rs/docs/guide/usage/linter) preset for TypeScript written mostly by AI agents and read
less by people. It bundles three things into one config:

- the 18 rules of [anti-slop](https://github.com/dmmulroy/anti-slop), which reject low-evidence patterns such as
  casts without a stated invariant, `unknown` parameters and ad hoc `typeof` narrowing;
- `agentic-lint/align-values`, which aligns the values of consecutive keys in objects, interfaces, type literals and
  typed class fields;
- unused-import removal, through oxlint's native `no-unused-vars`.

Everything runs in oxlint: no ESLint, no `typescript` package, and no plugin to install separately.

## Install

```sh
bun add -d @reliquary/agentic-lint oxlint@1.98.0
```

`oxlint` is a peer dependency pinned to an exact version: the custom rules run through oxlint's JavaScript plugin
support, which is in alpha and outside oxlint's semver promise.

## Use

Create `oxlint.config.ts` in the project root:

```ts
import { defineConfig } from 'oxlint';
import agenticLint from '@reliquary/agentic-lint';

export default defineConfig({
  extends: [agenticLint],
});
```

Then run it:

```sh
bunx oxlint            # report
bunx oxlint --fix      # fix what can be fixed: alignment, unused imports, blank lines
```

A TypeScript config file needs Bun or Node 22.18 or later.

When a tool or agent reads oxlint's output through a pipe under the Bun runtime (`bun --bun oxlint`), large
reports can arrive cut short. Write the report to a file instead (`bun --bun oxlint > report.txt`), or run oxlint
under Node.

### Changing a rule

Rules in your own config win over the preset:

```ts
export default defineConfig({
  extends: [agenticLint],
  rules:   { 'anti-slop/no-module-mocking': 'off' },
});
```

### With a formatter

The preset does not format. If the project uses a formatter such as oxfmt, run it **before** `oxlint --fix`:
a Prettier-style formatter removes the alignment, and the fix puts it back.

```sh
bunx oxfmt && bunx oxlint --fix
```

## Rules

| Rule | What it does | Fix |
| --- | --- | --- |
| `agentic-lint/align-values` | Aligns values one space after the longest key in a group of consecutive members | Yes |
| `no-unused-vars` | Reports unused variables and removes unused imports | Imports |
| `oxc/no-accumulating-spread` | Rejects spreading the accumulator in a reducer or loop | No |
| `anti-slop/no-array-filter-map` | Rejects `filter` followed by `map`, or `map` followed by `filter`, on an array | No |
| `anti-slop/no-chained-type-assertions` | Rejects `value as object as User` | No |
| `anti-slop/no-conditional-empty-object-spread` | Rejects `...(condition ? { field } : {})` | No |
| `anti-slop/no-known-value-widening` | Rejects known values flowing into `unknown`, `object` or open dictionary types | No |
| `anti-slop/no-module-mocking` | Rejects `jest.mock` and `vi.mock` | No |
| `anti-slop/no-object-parameters` | Rejects `object` as a parameter type | No |
| `anti-slop/no-reduce-accumulator-copy` | Rejects copying the accumulator inside a reducer | No |
| `anti-slop/no-reflect-apply` | Rejects `Reflect.apply` | No |
| `anti-slop/no-reflect-get` | Rejects `Reflect.get` | No |
| `anti-slop/no-runtime-typeof` | Rejects ad hoc `typeof` narrowing in favour of parsing at the boundary | No |
| `anti-slop/no-shape-in-symbol-names` | Rejects the word "shape" in names the file declares | No |
| `anti-slop/no-unknown-parameters` | Rejects `unknown` parameters, apart from `cause` and type-predicate subjects | No |
| `anti-slop/no-unknown-returns` | Rejects functions declared to return `unknown` or `Promise<unknown>` | No |
| `anti-slop/no-unknown-type-aliases` | Rejects type aliases that resolve to `unknown` | No |
| `anti-slop/no-unsafe-dictionary-type` | Rejects dictionaries of `unknown`, `any`, `object` or `{}` | No |
| `anti-slop/no-widen-then-assert` | Rejects widening a value and asserting it back to a narrower type | No |
| `anti-slop/require-readable-spacing` | Adds blank lines between declarations and before control flow and returns | Yes |
| `anti-slop/require-safety-comment-for-type-assertion` | Requires a `SAFETY:` comment stating the invariant behind each `as` cast | No |

oxlint's `correctness` category is set to `error`, so its built-in correctness rules fail the run instead of
warning. The anti-slop rules are described in full in the [anti-slop README](https://github.com/dmmulroy/anti-slop).

### `agentic-lint/align-values`

```ts
const settings = {
  name:    'reliquary',
  retries: 3,
};

interface RequestsConfig {
  network:      RequestAdapter;
  persistence?: PersistorAdapter;
}
```

It produces the same output as `@stylistic/key-spacing` with `{ mode: 'strict', align: 'value' }`:

- **Groups.** Members belong to one group while each starts on the line after the previous one; an unbroken run of
  comments may sit in between. A blank line, or a value that spans several lines, starts a new group.
- **Objects and import attributes.** The key width runs from the start of the member to the end of the key and is
  counted in characters as displayed, so an emoji counts as one. A value on the line after its key is left alone.
- **Interfaces, type literals and classes.** Values align on the column after the longest key, so modifiers,
  decorators and index signatures such as `[key: string]` count. A member whose type spans several lines is not
  changed but still counts toward the width, members sharing a line are left out of the group, and abstract and
  `accessor` fields are left alone.
- **Single line.** Members of a one-line object, interface or class get one space after the colon.

One deliberate difference: when a comment sits between an interface, type or class member's colon and its type,
`@stylistic` removes the comment while fixing; this rule leaves that member as written.

## The plugins on their own

To compose the rules into another config, both plugins are exported:

```ts
import { fileURLToPath } from 'node:url';

const antiSlopPlugin = fileURLToPath(import.meta.resolve('@reliquary/agentic-lint/anti-slop-plugin'));
const alignmentPlugin = fileURLToPath(import.meta.resolve('@reliquary/agentic-lint/alignment-plugin'));
```

Register them under `jsPlugins` with the names `anti-slop` and `agentic-lint`.

## License

[MIT](LICENSE) © Alex de Mulder. The bundled anti-slop rules and the ESLint Stylistic code they include are MIT
licensed by their authors; see [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md).
