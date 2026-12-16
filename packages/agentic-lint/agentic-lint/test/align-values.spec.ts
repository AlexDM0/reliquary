import { RuleTester } from 'oxlint/plugins-dev';

import { alignValuesRule } from '../src/alignment/align-values.ts';

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } });
const misaligned = { messageId: 'misalignedValue' };
const spaceBeforeColon = { messageId: 'spaceBeforeColon' };

tester.run('agentic-lint/align-values', alignValuesRule, {
  valid: [
    'const settings = {\n  name:    "reliquary",\n  retries: 3,\n};',
    'const point = { x: 1, y: 2 };',
    'const single = {\n  name: "only one",\n};',
    'interface Settings {\n  name:     string;\n  retries?: number;\n}',
    'type Point = {\n  x:      number;\n  yValue: number;\n};',
    'class Requests {\n  url:             string;\n  private logger:  Logger;\n  private headers: Headers;\n}',
    'const grouped = {\n  a:    1,\n  long: 2,\n\n  muchLongerKey: 3,\n};',
    'const withComment = {\n  first:  1,\n  // explains the second\n  second: 2,\n};',
    'const mixed = {\n  name:  "x",\n  method() { return 1; },\n  shorthand,\n  count: 2,\n};',
    'const computed = {\n  [key]: 1,\n  other: 2,\n};',
    'const spread = {\n  ...base,\n  name: "x",\n};',
    'const nested = {\n  outer: {\n    inner: 1,\n  },\n  other: 2,\n};',
    'interface Config {\n  log:             Logger;\n  defaultTimeout?: number;\n  options?: {\n    cache: boolean;\n  };\n}',
    'interface Commented {\n  name: /* kept as written */ string;\n  longerName: number;\n}',
  ],
  invalid: [
    {
      name:   'collapsed values in a multi-line object',
      code:   'const settings = {\n  name: "reliquary",\n  retries: 3,\n};',
      output: 'const settings = {\n  name:    "reliquary",\n  retries: 3,\n};',
      errors: [misaligned],
    },
    {
      name:   'extra spaces in a single-line object',
      code:   'const point = { x:   1, y: 2 };',
      output: 'const point = { x: 1, y: 2 };',
      errors: [misaligned],
    },
    {
      name:   'space between key and colon',
      code:   'const settings = {\n  name : "reliquary",\n  retries: 3,\n};',
      output: 'const settings = {\n  name:    "reliquary",\n  retries: 3,\n};',
      errors: [spaceBeforeColon, misaligned],
    },
    {
      name:   'interface members, optional marker counted in the key',
      code:   'interface Settings {\n  name: string;\n  retries?: number;\n}',
      output: 'interface Settings {\n  name:     string;\n  retries?: number;\n}',
      errors: [misaligned],
    },
    {
      name:   'class fields, modifiers counted in the key',
      code:   'class Requests {\n  private logger: Logger;\n  private headers?: Headers;\n}',
      output: 'class Requests {\n  private logger:   Logger;\n  private headers?: Headers;\n}',
      errors: [misaligned],
    },
    {
      name:   'type literal',
      code:   'type Point = {\n  x: number;\n  yValue: number;\n};',
      output: 'type Point = {\n  x:      number;\n  yValue: number;\n};',
      errors: [misaligned],
    },
    {
      name:   'a blank line starts a new group',
      code:   'const grouped = {\n  a: 1,\n  long: 2,\n\n  muchLongerKey:  3,\n};',
      output: 'const grouped = {\n  a:    1,\n  long: 2,\n\n  muchLongerKey: 3,\n};',
      errors: [misaligned, misaligned],
    },
    {
      name:   'a value spanning lines ends the group',
      code:   'const nested = {\n  outer: {\n    inner: 1,\n  },\n  b:     2,\n};',
      output: 'const nested = {\n  outer: {\n    inner: 1,\n  },\n  b: 2,\n};',
      errors: [misaligned],
    },
    {
      name:   'width counts characters, not bytes',
      code:   'const labels = {\n  ä: 1,\n  ab: 2,\n};',
      output: 'const labels = {\n  ä:  1,\n  ab: 2,\n};',
      errors: [misaligned],
    },
  ],
});
