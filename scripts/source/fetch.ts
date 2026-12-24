import { setTimeout as sleep } from 'node:timers/promises';

export const agent = 'CodePrivacy/1.0 (+https://codeprivacy.peng.ly/methodology)';

const TIMEOUT = 30_000;
const GAP = 2000;
const MAX_LENGTH = 12_000_000;
const waits = [10_000, 30_000];

type Failure = { failed: string; status?: number };
export type Page = { body: string; type: string } | Failure;
export type Rule = { allow: boolean; pattern: RegExp; length: number };

const rule = (allow: boolean, path: string): Rule => {
  const source = path.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return { allow, length: path.length, pattern: new RegExp(`^${source}`) };
};

/** The rules a robots.txt gives our agent, or everyone when it doesn't name us */
export function parseRobots(text: string, name = 'codeprivacy'): Rule[] {
  const groups: { agents: string[]; rules: Rule[] }[] = [];
  let naming = false;
  for (const line of text.split(/\r?\n/)) {
    const [, key, value] = line.replace(/#.*/, '').match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/) ?? [];
    const field = key?.toLowerCase();
    if (field === 'user-agent') {
      if (!naming) groups.push({ agents: [], rules: [] });
      groups.at(-1)!.agents.push(value.toLowerCase());
      naming = true;
    } else if (field === 'allow' || field === 'disallow') {
      naming = false;
      if (value) groups.at(-1)?.rules.push(rule(field === 'allow', value));
    }
  }
  const forUs = groups.filter(({ agents }) => agents.includes(name));
  const chosen = forUs.length ? forUs : groups.filter(({ agents }) => agents.includes('*'));
  return chosen.flatMap(({ rules }) => rules);
}

/** The longest matching rule wins, and allow wins a tie */
export function allows(rules: Rule[], path: string) {
  const [best] = rules
    .filter(({ pattern }) => pattern.test(path))
    .sort((a, b) => b.length - a.length || Number(b.allow) - Number(a.allow));
  return best?.allow ?? true;
}

async function get(url: string): Promise<Page> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': agent,
        Accept: 'text/html,text/plain;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en'
      },
      signal: AbortSignal.timeout(TIMEOUT)
    });
    const { status } = response;
    const type = response.headers.get('content-type') ?? '';
    if (status !== 200) return { failed: `HTTP ${status}`, status };
    if (/pdf|octet-stream|image/.test(type)) return { failed: 'not a web page', status };
    const body = await response.text();
    return body.length > MAX_LENGTH ? { failed: 'too big', status } : { body, type };
  } catch (error) {
    const { name, cause, message } = error as Error & { cause?: { code?: string } };
    return { failed: name === 'TimeoutError' ? 'timed out' : (cause?.code ?? message) };
  }
}

const worthRetrying = (page: Page): page is Failure =>
  'failed' in page && (!page.status || page.status === 429 || page.status >= 500);

/** One host, one request at a time, with a breather between them */
export class Host {
  #origin: string;
  #rules?: Promise<Rule[]>;
  #queue: Promise<unknown> = Promise.resolve();

  constructor(origin: string) {
    this.#origin = origin;
  }

  #inTurn<Result>(job: () => Promise<Result>) {
    const result = this.#queue.then(job);
    this.#queue = result.then(() => sleep(GAP));
    return result;
  }

  async #robots() {
    const page = await this.#inTurn(() => get(`${this.#origin}/robots.txt`));
    return 'body' in page && !/html/.test(page.type) ? parseRobots(page.body) : [];
  }

  async read(url: string): Promise<Page> {
    const { pathname, search } = new URL(url);
    if (!allows(await (this.#rules ??= this.#robots()), pathname + search))
      return { failed: 'robots.txt says no' };

    return this.#inTurn(async () => {
      let page = await get(url);
      for (const wait of waits) {
        if (!worthRetrying(page)) break;
        await sleep(wait);
        page = await get(url);
      }
      return page;
    });
  }
}
