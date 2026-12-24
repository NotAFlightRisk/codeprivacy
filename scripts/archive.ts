import { readFileSync, writeFileSync } from 'node:fs';
import type { IncomingMessage } from 'node:http';
import { get } from 'node:https';
import { setTimeout as sleep } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import { brotliDecompressSync, gunzipSync, inflateSync } from 'node:zlib';
import { loadTools, readYaml } from '#lib/data/load.ts';
import type { RawTool } from '#lib/data/types.ts';
import { agent } from './source/fetch.ts';
import { locate } from './source/page.ts';

// Gives every quote an archived copy that still has it, saving a new one when there's none

const { values: args } = parseArgs({ options: { tool: { type: 'string', multiple: true } } });

const WAYBACK = 'https://web.archive.org';
const GAP = 2500;
const TIMEOUT = 90_000;
const waits = [20_000, 60_000];
const NEWEST = 4;

interface Reply {
  status: number;
  headers: IncomingMessage['headers'];
  body: string;
}

const unpack = { gzip: gunzipSync, br: brotliDecompressSync, deflate: inflateSync };

// the archive turns fetch() away, so this asks over plain https
const request = (url: string) =>
  new Promise<{ response: IncomingMessage; packed: Buffer }>((resolve, reject) => {
    const call = get(url, { headers: { 'User-Agent': agent }, timeout: TIMEOUT }, (response) => {
      const chunks: Buffer[] = [];
      response.on('data', (chunk) => chunks.push(chunk));
      response.on('error', reject);
      response.on('end', () => resolve({ response, packed: Buffer.concat(chunks) }));
    });
    call.on('timeout', () => call.destroy(new Error('timed out')));
    call.on('error', reject);
  });

async function attempt(path: string): Promise<Reply> {
  try {
    const { response, packed } = await request(`${WAYBACK}${path}`);
    const { statusCode = 0, headers } = response;
    const open = unpack[headers['content-encoding'] as keyof typeof unpack];
    return { status: statusCode, headers, body: (open?.(packed) ?? packed).toString() };
  } catch (error) {
    return { status: 0, headers: {}, body: (error as Error).message };
  }
}

let turn = Promise.resolve();

async function ask(path: string): Promise<Reply> {
  await (turn = turn.then(() => sleep(GAP)));
  let reply = await attempt(path);
  for (const wait of waits) {
    if (reply.status && reply.status !== 429 && reply.status < 500) break;
    await sleep(wait);
    reply = await attempt(path);
  }
  return reply;
}

const once = <Result>(job: (key: string) => Promise<Result>) => {
  const done = new Map<string, Promise<Result>>();
  return (key: string) => done.get(key) ?? done.set(key, job(key)).get(key)!;
};

const capturesOf = once(async (url) => {
  const query = new URLSearchParams({ url, fl: 'timestamp', filter: 'statuscode:200' });
  const { status, body } = await ask(`/cdx/search/cdx?${query}&limit=-${NEWEST}`);
  return status === 200 ? body.trim().split('\n').filter(Boolean).reverse() : [];
});
const open = once(async (capture) => {
  const reply = await ask(`/web/${capture}`);
  const moved = reply.headers.location?.replace(WAYBACK, '');
  return moved?.startsWith('/web/') ? ask(moved) : reply;
});
const save = once(
  async (url) => (await ask(`/save/${url}`)).headers.location?.match(/\/web\/(\d{14})/)?.[1]
);

const has = async (stamp: string, url: string, quote: string) => {
  const { status, body, headers } = await open(`${stamp}id_/${url}`);
  return status === 200 && locate(quote, body, headers['content-type']).found;
};

async function findCopy(url: string, quote: string) {
  for (const stamp of await capturesOf(url)) if (await has(stamp, url, quote)) return stamp;
  const stamp = await save(url);
  if (stamp && (await has(stamp, url, quote))) return stamp;
}

// goes in under the read date, so the rest of the file stays as it was written
function addCopy(file: string, key: string, archive: string) {
  const line = readYaml(file).lineOf(['sources', key, 'read']);
  const lines = readFileSync(file, 'utf8').split('\n');
  const [, indent] = lines[line - 1].match(/^(\s+)read:/) ?? [];
  if (!indent) return console.log(`   add it by hand: ${archive}`);
  lines.splice(line, 0, `${indent}archive: ${archive}`);
  writeFileSync(file, lines.join('\n'));
}

await Promise.all(
  loadTools()
    .filter(({ id }) => !args.tool || args.tool.includes(id))
    .map(async ({ id, file, raw }) => {
      for (const [key, source] of Object.entries((raw as RawTool)?.sources ?? {})) {
        if (source.archive || source.by_hand) continue;
        const [url] = source.url.split('#');
        const stamp = await findCopy(url, source.quote);
        console.log(`${stamp ? '✅' : '❌'} ${id}/${key}: ${stamp ?? 'no copy has the quote'}`);
        if (stamp) addCopy(file, key, `${WAYBACK}/web/${stamp}/${url}`);
      }
    })
);
