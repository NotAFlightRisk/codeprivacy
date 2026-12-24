import { appendFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { dataDir, loadStatus, loadTools } from '#lib/data/load.ts';
import type { RawTool, Status } from '#lib/data/types.ts';
import { Host, type Page } from './source/fetch.ts';
import { syncIssues } from './source/issues.ts';
import { judge } from './source/page.ts';
import { next, type Outcome } from './source/status.ts';

const { values: args } = parseArgs({
  options: {
    tool: { type: 'string', multiple: true },
    write: { type: 'boolean' },
    issues: { type: 'boolean' }
  }
});

const today = new Date().toISOString().slice(0, 10);
const sources = loadTools()
  .filter(({ id }) => !args.tool || args.tool.includes(id))
  .flatMap(({ id, raw }) => {
    const { name, sources = {} } = (raw ?? {}) as RawTool;
    return Object.entries(sources)
      .filter(([, { by_hand }]) => !by_hand)
      .map(([key, source]) => ({ key: `${id}/${key}`, tool: name, source }));
  });

const hosts = new Map<string, Host>();
const pages = new Map<string, Promise<Page>>();
const upsert = <Key, Value>(map: Map<Key, Value>, key: Key, make: () => Value) =>
  map.get(key) ?? map.set(key, make()).get(key)!;

function pageAt(address: string, attempt: number) {
  const { origin, href, hash } = new URL(address);
  const url = href.slice(0, href.length - hash.length);
  const host = upsert(hosts, origin, () => new Host(origin));
  return upsert(pages, `${attempt} ${url}`, () => host.read(url));
}

// a page can load half empty, so a missing quote gets a second look
async function look(url: string, quote: string, attempt = 1): Promise<Outcome> {
  const outcome = judge(await pageAt(url, attempt), quote);
  const missing = 'found' in outcome && !outcome.found;
  return missing && attempt === 1 ? look(url, quote, 2) : outcome;
}

const results = await Promise.all(
  sources.map(async (item) => ({
    ...item,
    outcome: await look(item.source.url, item.source.quote)
  }))
);

const icon = (outcome: Outcome) => ('failed' in outcome ? '➖' : outcome.found ? '✅' : '❌');
const verdict = (outcome: Outcome) =>
  'failed' in outcome ? outcome.failed : outcome.found ? 'found' : 'not on the page';
for (const { key, outcome, source } of results)
  console.log(`${icon(outcome)} ${key}: ${verdict(outcome)} - ${source.url}`);

const missing = results.filter(({ outcome }) => 'found' in outcome && !outcome.found);
const failed = results.filter(({ outcome }) => 'failed' in outcome);
const summary = `${results.length} quotes checked, ${missing.length} missing, ${failed.length} we couldn't load`;
console.log(`\n${summary}`);

if (args.write) {
  const before = loadStatus();
  const status: Status = {
    checked: today,
    sources: {
      ...(args.tool && before.sources),
      ...Object.fromEntries(
        results.map(({ key, source, outcome }) => [
          key,
          next(before.sources[key], outcome, source.read, today)
        ])
      )
    }
  };
  writeFileSync(join(dataDir, 'status.json'), `${JSON.stringify(status, null, 2)}\n`);
  const flagged = results
    .map(({ outcome: _, ...item }) => ({ ...item, watch: status.sources[item.key] }))
    .filter(({ watch }) => watch.changed);
  if (args.issues && !args.tool) syncIssues(flagged);
}

if (process.env.GITHUB_STEP_SUMMARY) {
  const rows = [...missing, ...failed].map(
    ({ key, outcome, source }) =>
      `| ${icon(outcome)} | \`${key}\` | [${verdict(outcome)}](${source.url}) |`
  );
  const table = rows.length ? ['', '| | Source | |', '| --- | --- | --- |', ...rows] : [];
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, [`### ${summary}`, ...table, ''].join('\n'));
}

process.exitCode = missing.length && !args.write ? 1 : 0;
