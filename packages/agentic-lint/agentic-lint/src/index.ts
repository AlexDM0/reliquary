import { fileURLToPath } from 'node:url';

import type { OxlintConfig } from 'oxlint';

export const ANTI_SLOP_RULE_NAMES = [
  'no-array-filter-map',
  'no-chained-type-assertions',
  'no-conditional-empty-object-spread',
  'no-known-value-widening',
  'no-module-mocking',
  'no-object-parameters',
  'no-reduce-accumulator-copy',
  'no-reflect-apply',
  'no-reflect-get',
  'no-runtime-typeof',
  'no-shape-in-symbol-names',
  'no-unknown-parameters',
  'no-unknown-returns',
  'no-unknown-type-aliases',
  'no-unsafe-dictionary-type',
  'no-widen-then-assert',
  'require-readable-spacing',
  'require-safety-comment-for-type-assertion',
] as const;

// The plugins are separate entry files next to this one: `.ts` sources when run from `src`, built `.js` files in `dist`.
const ownExtension = import.meta.url.endsWith('.ts') ? '.ts' : '.js';

function pluginPath(entryName: string): string {
  return fileURLToPath(new URL(`./${entryName}${ownExtension}`, import.meta.url));
}

type AntiSlopRuleName = typeof ANTI_SLOP_RULE_NAMES[number];

const antiSlopRules = Object.fromEntries(ANTI_SLOP_RULE_NAMES.map((ruleName) => [`anti-slop/${ruleName}`, 'error'])) as Record<`anti-slop/${AntiSlopRuleName}`, 'error'>;

/** The agentic-lint oxlint config: compose it with `defineConfig({ extends: [agenticLint] })` in `oxlint.config.ts`. */
export const agenticLint = {
  categories: { correctness: 'error' },
  jsPlugins:  [
    { name: 'anti-slop', specifier: pluginPath('anti-slop-plugin') },
    { name: 'agentic-lint', specifier: pluginPath('alignment-plugin') },
  ],
  rules: {
    'no-unused-vars':             ['error', { fix: { imports: 'safe-fix' } }],
    'oxc/no-accumulating-spread': 'error',
    'agentic-lint/align-values':  'error',
    ...antiSlopRules,
  },
} satisfies OxlintConfig;

export default agenticLint;
