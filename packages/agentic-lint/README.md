# agentic-lint

An oxlint preset for TypeScript written mostly by AI agents, where the linter has to keep the code consistent
because people read less of it.

| Package | What |
| --- | --- |
| [`@reliquary/agentic-lint`](agentic-lint) | oxlint config with the 18 anti-slop rules, value alignment and unused-import removal. |

The package bundles a vendored copy of [anti-slop](https://github.com/dmmulroy/anti-slop) and its own alignment
rule as oxlint JavaScript plugins, and builds to ESM with types. `oxlint` is a peer dependency pinned to an exact
version.

## Layout

```
packages/agentic-lint/
  agentic-lint/          # @reliquary/agentic-lint
    src/anti-slop/       #   vendored anti-slop rules (re-synced from upstream, never edited)
    src/alignment/       #   the align-values rule
  docs/                  # agentic-lint doc pages
```

See the repo [README](../../README.md) for workspace-wide tooling and commands.

## License

[MIT](../../LICENSE) © Alex de Mulder. Bundled third-party code: see
[THIRD-PARTY-LICENSES.md](agentic-lint/THIRD-PARTY-LICENSES.md).
