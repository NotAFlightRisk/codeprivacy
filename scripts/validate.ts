import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { check, type Problem } from '#lib/data/check.ts';
import { dataDir, loadFields, loadTools, readYaml } from '#lib/data/load.ts';

const { values: args } = parseArgs({ options: { since: { type: 'string' } } });

const tools = loadTools();
const today = new Date().toISOString().slice(0, 10);
const changed =
  args.since &&
  execFileSync('git', ['diff', '--name-only', args.since, '--', 'data'], { encoding: 'utf8' });

const problems = check(loadFields(), tools, readYaml(join(dataDir, 'changes.yml')), {
  icons: resolve('static/icons'),
  today
})
  .map((problem) => ({ ...problem, file: relative(process.cwd(), problem.file) }))
  .filter(({ warning, file }) => !warning || changed === undefined || changed.includes(file));

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
const describe = ({ path, message }: Problem) => `${path} ${message}`.trim();

for (const [file, list] of Map.groupBy(problems, (problem) => problem.file)) {
  console.log(`\n${file}`);
  for (const problem of list) {
    const text = describe(problem);
    console.log(`  ${problem.warning ? '⚠' : '✗'} line ${problem.line}: ${text}`);
    if (process.env.GITHUB_ACTIONS)
      console.log(
        `::${problem.warning ? 'warning' : 'error'} file=${file},line=${problem.line}::${text}`
      );
  }
}

const errors = problems.filter(({ warning }) => !warning).length;
const warnings = problems.length - errors;
const verdict = errors
  ? `❌ ${plural(errors, 'problem')} to fix before this can go in`
  : `✅ ${plural(tools.length, 'tool')} look good`;
console.log(`\n${verdict}${warnings ? `, plus ${plural(warnings, 'warning')}` : ''}`);

if (process.env.GITHUB_STEP_SUMMARY) {
  const rows = problems.map(
    (problem) =>
      `| ${problem.warning ? '⚠️' : '❌'} | \`${problem.file}:${problem.line}\` | ${describe(problem).replaceAll('|', '\\|')} |`
  );
  const table = rows.length ? ['', '| | Where | What |', '| --- | --- | --- |', ...rows] : [];
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, [`### ${verdict}`, ...table, ''].join('\n'));
}

process.exitCode = errors ? 1 : 0;
