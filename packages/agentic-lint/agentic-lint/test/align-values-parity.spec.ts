import { mkdtemp, rm }   from 'node:fs/promises';
import { tmpdir }        from 'node:os';
import { join }          from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  afterAll,
  beforeAll,
  expect,
  test
} from 'bun:test';

// Each expected output is what @stylistic/key-spacing 2.13.0 with { mode: 'strict', align: 'value' } produces for the code.
const PARITY_CASES = [
  {
    name:     'a type spanning lines still counts toward the width',
    code:     'interface Config {\n  a: string;\n  veryLongKey: {\n    b: number;\n  };\n}',
    expected: 'interface Config {\n  a:           string;\n  veryLongKey: {\n    b: number;\n  };\n}',
  },
  {
    name:     'index signature in an interface',
    code:     'interface Lookup {\n  [key: string]: number;\n  name: number;\n}',
    expected: 'interface Lookup {\n  [key: string]: number;\n  name:          number;\n}',
  },
  {
    name:     'index signature after a property',
    code:     'interface Lookup {\n  a: number;\n  [key: string]: number;\n}',
    expected: 'interface Lookup {\n  a:             number;\n  [key: string]: number;\n}',
  },
  {
    name:     'index signature in a class',
    code:     'class Lookup {\n  [key: string]: number;\n  name: number;\n}',
    expected: 'class Lookup {\n  [key: string]: number;\n  name:          number;\n}',
  },
  {
    name:     'abstract properties are not aligned',
    code:     'abstract class Base {\n  abstract name: string;\n  value: number;\n  abstract veryLongName: string;\n}',
    expected: 'abstract class Base {\n  abstract name: string;\n  value: number;\n  abstract veryLongName: string;\n}',
  },
  {
    name:     'members sharing a line in an interface',
    code:     'interface SameLine {\n  a: string; bb: number;\n  cccc: boolean;\n}',
    expected: 'interface SameLine {\n  a: string; bb: number;\n  cccc: boolean;\n}',
  },
  {
    name:     'emoji keys are measured in graphemes in objects',
    code:     'const labels = {\n  \'👍🏽\': 1,\n  \'abcd\': 2,\n};',
    expected: 'const labels = {\n  \'👍🏽\':    1,\n  \'abcd\': 2,\n};',
  },
  {
    name:     'emoji keys are measured in graphemes in interfaces',
    code:     'interface Labels {\n  \'👍🏽\': number;\n  \'abcd\': number;\n}',
    expected: 'interface Labels {\n  \'👍🏽\':    number;\n  \'abcd\': number;\n}',
  },
  {
    name:     'comment between colon and value in an object',
    code:     'const commented = {\n  name: /* why */ "x",\n  longerName: 1,\n};',
    expected: 'const commented = {\n  name:       /* why */ "x",\n  longerName: 1,\n};',
  },
  {
    name:     'interface key measured by its column',
    code:     'interface Commented {\n  /* c */ a: string;\n  bbbb: number;\n}',
    expected: 'interface Commented {\n  /* c */ a: string;\n  bbbb:      number;\n}',
  },
  {
    name:     'multi-line import attributes',
    code:     'import data from \'./data.json\' with {\n  type: \'json\',\n  integrity: \'sha\',\n};\nexport { data };',
    expected: 'import data from \'./data.json\' with {\n  type:      \'json\',\n  integrity: \'sha\',\n};\nexport { data };',
  },
  {
    name:     'windows line endings',
    code:     'const settings = {\r\n  name: "x",\r\n  retries: 3,\r\n};',
    expected: 'const settings = {\r\n  name:    "x",\r\n  retries: 3,\r\n};',
  },
  {
    name:     'decorated class field',
    code:     'class Model {\n  @column() name: string;\n  id: number;\n}',
    expected: 'class Model {\n  @column() name: string;\n  id:             number;\n}',
  },
  {
    name:     'accessor and static fields',
    code:     'class Store {\n  static count: number;\n  accessor value: string;\n  id: number;\n}',
    expected: 'class Store {\n  static count: number;\n  accessor value: string;\n  id:           number;\n}',
  },
  {
    name:     'value on the next line is left alone',
    code:     'const settings = {\n  name:\n    "x",\n  retries: 3,\n};',
    expected: 'const settings = {\n  name:\n    "x",\n  retries: 3,\n};',
  },
  {
    name:     'nested object values are aligned per object',
    code:     'const outer = {\n  inner: {\n    a: 1,\n    bbb: 2,\n  },\n  c: 3,\n};',
    expected: 'const outer = {\n  inner: {\n    a:   1,\n    bbb: 2,\n  },\n  c: 3,\n};',
  },
  {
    name:     'single-line interface body',
    code:     'interface Point { x:   number; y: number }',
    expected: 'interface Point { x: number; y: number }',
  },
  {
    name:     'space before colon in an interface',
    code:     'interface Settings {\n  name : string;\n  retries: number;\n}',
    expected: 'interface Settings {\n  name:    string;\n  retries: number;\n}',
  },
];

const alignmentPluginPath = fileURLToPath(new URL('../src/alignment-plugin.ts', import.meta.url));
const oxlintExecutable = fileURLToPath(import.meta.resolve('oxlint/package.json').replace('package.json', 'bin/oxlint'));
const FIX_ROUNDS = 3;

let projectFolder = '';

beforeAll(async () => {
  projectFolder = await mkdtemp(join(tmpdir(), 'agentic-lint-parity-'));
  await Bun.write(join(projectFolder, 'oxlint.json'), JSON.stringify({
    categories: { correctness: 'off' },
    jsPlugins:  [{ name: 'agentic-lint', specifier: alignmentPluginPath }],
    rules:      { 'agentic-lint/align-values': 'error' },
  }));

  for (const [caseIndex, parityCase] of PARITY_CASES.entries()) {
    await Bun.write(join(projectFolder, `case${caseIndex}.ts`), parityCase.code);
  }

  for (let round = 0; round < FIX_ROUNDS; round++) {
    const fixProcess = Bun.spawn([process.execPath, '--bun', oxlintExecutable, '-c', 'oxlint.json', '--fix', '.'], { cwd: projectFolder, stdout: 'ignore', stderr: 'ignore' });

    await fixProcess.exited;
  }
});

afterAll(async () => {
  await rm(projectFolder, { recursive: true, force: true });
});

test.each(PARITY_CASES.map((parityCase, caseIndex) => ({ ...parityCase, caseIndex })))('matches @stylistic/key-spacing: $name', async ({ caseIndex, expected }) => {
  expect(await Bun.file(join(projectFolder, `case${caseIndex}.ts`)).text()).toBe(expected);
});
