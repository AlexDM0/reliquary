# Vendored anti-slop

Source: [dmmulroy/anti-slop](https://github.com/dmmulroy/anti-slop), commit
`63dbb09f73438e550a6991dc6d778f979ffbf183` (20 November 2026), MIT-licensed (`LICENSE`).

Copied unchanged from upstream `src/`: `index.ts`, `rules/`, `shared/`, `vendor/` and the rule tests
(`rules/*.test.ts`). Not copied: the opt-in Effect rules (`effect/`) and
`rules/require-readable-spacing-cli.test.ts`, which shells out to `pnpm`; the package's own
`test/config.spec.ts` covers running the rules through the oxlint CLI.

The files keep upstream's style and compiler settings, so a re-sync is a plain copy:

1. Copy the same files from the new upstream commit over this folder.
2. Update the commit here and in `THIRD-PARTY-LICENSES.md`.
3. If upstream added or removed a rule, update `ANTI_SLOP_RULE_NAMES` in `src/index.ts`; the
   preset test fails until the list matches the plugin.
4. Run `bun run typecheck` and `bun test`.
