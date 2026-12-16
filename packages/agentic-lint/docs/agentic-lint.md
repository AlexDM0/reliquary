# agentic-lint

`@reliquary/agentic-lint` is an [oxlint](https://oxc.rs/docs/guide/usage/linter) preset for TypeScript written
mostly by AI agents. It combines:

- the 18 rules of [anti-slop](https://github.com/dmmulroy/anti-slop), vendored from commit `63dbb09`;
- `agentic-lint/align-values`, which aligns the values of consecutive keys;
- unused-import removal through oxlint's native `no-unused-vars`;
- `oxc/no-accumulating-spread`, and oxlint's `correctness` category raised to `error`.

## Install

```sh
bun add -d @reliquary/agentic-lint oxlint@1.98.0
```

`oxlint` is a peer dependency pinned to an exact version, because the custom rules run through oxlint's JavaScript
plugin support, which is in alpha and outside oxlint's semver promise.

## Configure

```ts
// oxlint.config.ts
import { defineConfig } from 'oxlint';
import agenticLint from '@reliquary/agentic-lint';

export default defineConfig({
  extends: [agenticLint],
});
```

A TypeScript config file needs Bun or Node 22.18 or later. Rules set in your own config win over the preset:

```ts
export default defineConfig({
  extends: [agenticLint],
  rules:   { 'anti-slop/no-module-mocking': 'off' },
});
```

## Run

```sh
bunx oxlint            # report
bunx oxlint --fix      # fix alignment, unused imports and blank lines
```

Under the Bun runtime (`bun --bun oxlint`), large reports read through a pipe can arrive cut short; write the
report to a file, or run oxlint under Node, when a tool or agent parses it.

The preset does not format. With a Prettier-style formatter such as oxfmt, run the formatter first and
`oxlint --fix` second: the formatter removes the alignment and the fix restores it.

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

## align-values

```ts
const settings = {
  name:    'reliquary',
  retries: 3,
};

class Requests {
  url:             string;
  private logger:  Logger;
  private headers: Headers;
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
