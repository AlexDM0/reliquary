import { existsSync }    from 'node:fs';
import { mkdtemp, rm }   from 'node:fs/promises';
import { tmpdir }        from 'node:os';
import { join }          from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  test
} from 'bun:test';

import { ANTI_SLOP_RULE_NAMES, agenticLint } from '../src/index.ts';

const packageFolder = fileURLToPath(new URL('..', import.meta.url));
const oxlintExecutable = fileURLToPath(import.meta.resolve('oxlint/package.json').replace('package.json', 'bin/oxlint'));

const SAMPLE_SOURCE = [
  'import { unusedHelper } from "./unused-helper";',
  '',
  'const settings = {',
  '  name: "reliquary",',
  '  retries: 3,',
  '};',
  '',
  'export function readName(input: unknown): string {',
  '  if (typeof input === "string") return input;',
  '  return settings.name;',
  '}',
  '',
].join('\n');

interface OxlintReport {
  diagnostics: { code: string }[];
}

interface LoadedPlugin {
  default: { rules: Record<string, unknown> };
}

async function runOxlint(projectFolder: string, extraArguments: string[]): Promise<OxlintReport> {
  const reportPath = join(projectFolder, 'report.json');

  await rm(reportPath, { force: true });
  // oxlint under the Bun runtime truncates large reports written to a pipe, so the report goes to a file.
  const oxlintProcess = Bun.spawn([process.execPath, '--bun', oxlintExecutable, ...extraArguments, '--format', 'json', 'sample.ts'], {
    cwd:    projectFolder,
    stdout: Bun.file(reportPath),
    stderr: 'pipe',
  });

  await oxlintProcess.exited;

  return JSON.parse(await Bun.file(reportPath).text()) as OxlintReport;
}

describe('the preset', () => {
  test('enables every anti-slop rule the vendored plugin defines, and no other', async () => {
    const antiSlopEntry = agenticLint.jsPlugins.find((plugin) => plugin.name === 'anti-slop')!;
    const loadedPlugin = await import(antiSlopEntry.specifier) as LoadedPlugin;
    const pluginRuleNames = Object.keys(loadedPlugin.default.rules).sort();
    const presetRuleNames: string[] = [...ANTI_SLOP_RULE_NAMES].sort();

    expect(presetRuleNames).toEqual(pluginRuleNames);
    expect(Object.keys(agenticLint.rules).filter((ruleName) => ruleName.startsWith('anti-slop/'))).toHaveLength(18);
  });

  test('points every plugin at a file that exists', () => {
    for (const plugin of agenticLint.jsPlugins) {
      expect(existsSync(plugin.specifier)).toBe(true);
    }
  });
});

const ENTRIES = [
  { name: 'source', entryPath: join(packageFolder, 'src/index.ts') },
  { name: 'built package', entryPath: join(packageFolder, 'dist/index.js') },
];

describe.each(ENTRIES)('oxlint extending the preset from the $name', ({ entryPath }) => {
  let projectFolder = '';

  beforeAll(async () => {
    if (!existsSync(entryPath)) {
      throw new Error(`${entryPath} is missing: run "bun run build" before the tests`);
    }

    projectFolder = await mkdtemp(join(tmpdir(), 'agentic-lint-'));
    await Bun.write(join(projectFolder, 'oxlint.config.ts'), [
      'import { defineConfig } from "oxlint";',
      `import agenticLint from ${JSON.stringify(entryPath)};`,
      '',
      'export default defineConfig({ extends: [agenticLint] });',
      '',
    ].join('\n'));
  });

  afterAll(async () => {
    await rm(projectFolder, { recursive: true, force: true });
  });

  test('reports alignment, unused imports and anti-slop findings', async () => {
    await Bun.write(join(projectFolder, 'sample.ts'), SAMPLE_SOURCE);

    const findingCodes = (await runOxlint(projectFolder, [])).diagnostics.map((diagnostic) => diagnostic.code);

    expect(findingCodes).toContain('agentic-lint(align-values)');
    expect(findingCodes).toContain('eslint(no-unused-vars)');
    expect(findingCodes).toContain('anti-slop(no-runtime-typeof)');
    expect(findingCodes).toContain('anti-slop(no-unknown-parameters)');
  });

  test('--fix aligns values and removes the unused import', async () => {
    await Bun.write(join(projectFolder, 'sample.ts'), SAMPLE_SOURCE);
    await runOxlint(projectFolder, ['--fix']);

    const fixedSource = await Bun.file(join(projectFolder, 'sample.ts')).text();

    expect(fixedSource).not.toContain('unusedHelper');
    expect(fixedSource).toContain('  name:    "reliquary",\n  retries: 3,');
  });
});

describe('a project overriding the preset', () => {
  let projectFolder = '';

  beforeAll(async () => {
    projectFolder = await mkdtemp(join(tmpdir(), 'agentic-lint-override-'));
    await Bun.write(join(projectFolder, 'oxlint.config.ts'), [
      'import { defineConfig } from "oxlint";',
      `import agenticLint from ${JSON.stringify(join(packageFolder, 'src/index.ts'))};`,
      '',
      'export default defineConfig({',
      '  extends: [agenticLint],',
      '  rules:   { "anti-slop/no-runtime-typeof": "off" },',
      '});',
      '',
    ].join('\n'));
    await Bun.write(join(projectFolder, 'sample.ts'), SAMPLE_SOURCE);
  });

  afterAll(async () => {
    await rm(projectFolder, { recursive: true, force: true });
  });

  test('can switch one rule off and keep the rest', async () => {
    const findingCodes = (await runOxlint(projectFolder, [])).diagnostics.map((diagnostic) => diagnostic.code);

    expect(findingCodes).not.toContain('anti-slop(no-runtime-typeof)');
    expect(findingCodes).toContain('anti-slop(no-unknown-parameters)');
    expect(findingCodes).toContain('agentic-lint(align-values)');
  });
});
