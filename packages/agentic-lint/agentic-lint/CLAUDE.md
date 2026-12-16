# @reliquary/agentic-lint — design decisions

Accepted, deliberate behaviours. Preserve them and their reasons on any change.

- **`src/anti-slop/` is vendored verbatim.** It keeps upstream's code style and compiler settings, is excluded
  from the repo's ESLint and main tsconfig, and is type-checked under its own `tsconfig.anti-slop.json`. Never
  edit it in place: re-sync from upstream as described in `src/anti-slop/UPSTREAM.md`.
- **oxlint and `@oxlint/plugins` are pinned to the same exact version.** anti-slop requires the two to match, and
  the JavaScript plugin bridge is outside oxlint's semver promise. Bump both together and re-run the tests.
- **`align-values` mirrors `@stylistic/key-spacing` (`mode: 'strict'`, `align: 'value'`).** Like `@stylistic` it has
  two halves: objects and import attributes (whitespace around the colon, grapheme widths) and interface, type and
  class bodies (column-based widths, index signatures, multi-line types counted but not changed, same-line members
  ungrouped). `test/align-values-parity.spec.ts` holds `@stylistic`'s own output for the edge cases; a change that
  makes it diverge is a bug. The one accepted difference: a type member with a comment after its colon is left as
  written, because `@stylistic` deletes the comment there.
- **The preset does not format.** A formatter run after `oxlint --fix` removes the alignment, so the documented
  order is formatter first, then `oxlint --fix`.
- **Plugin paths resolve next to the entry file** (`.ts` in `src`, `.js` in `dist`), so the same config works from
  source in tests and from the published package.
- **`correctness` is `error`, not oxlint's default warning**: agents act on failures, not warnings.
