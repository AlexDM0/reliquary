# @reliquary/eslint-config-react

## 1.0.1

### Patch Changes

- Raise the floors of `eslint-plugin-react` (`^7.35.0`), `eslint-plugin-jest` (`^28.7.0`) and `eslint-plugin-testing-library` (`^6.4.0`). The previous floors resolved to versions whose peer ranges stop at ESLint 8 — and `eslint-plugin-jest` below 28.7.0 caps `@typescript-eslint/eslint-plugin` at 7, conflicting with the base config's `typescript-eslint` 8 — so a consumer whose resolution landed on a floor hit a peer-resolution failure on npm. No rule changes.
- Updated dependencies
  - @reliquary/eslint-config@1.0.1

## 1.0.0

### Major Changes

- First stable release. Promotes the base ESLint config and its React layer to 1.0.0, locking in the rule sets and the `^1.0.0` peer range between them.

### Patch Changes

- Updated dependencies
  - @reliquary/eslint-config@1.0.0
