# @reliquary/eslint-config

## 1.0.1

### Patch Changes

- Bump `eslint-plugin-unused-imports` to `^4` and raise the `eslint-plugin-import` floor to `^2.31.0` (2.29.1–2.30.0 stop at ESLint 8). Version 3 declared `eslint: "8"` and `@typescript-eslint/eslint-plugin: "6 - 7"` as peers, so installing this config alongside ESLint 9 failed peer resolution on npm and forced consumers to add an override. Version 4 accepts `eslint` 8/9/10 and `@typescript-eslint/eslint-plugin` 5–8; the `unused-imports/no-unused-imports` rule is unchanged.

## 1.0.0

### Major Changes

- First stable release. Promotes the base ESLint config and its React layer to 1.0.0, locking in the rule sets and the `^1.0.0` peer range between them.
