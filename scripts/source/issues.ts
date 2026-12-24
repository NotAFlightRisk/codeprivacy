import { execFileSync } from 'node:child_process';
import type { Source, Watch } from '#lib/data/types.ts';

export interface Flagged {
  key: string;
  tool: string;
  source: Source;
  watch: Watch;
}

type Issue = { number: number; title: string; body: string };

const LABEL = 'source-check';

const gh = (...args: string[]) => execFileSync('gh', args, { encoding: 'utf8' });
const marker = (key: string) => `<!-- ${key} -->`;

export function describe({ key, tool, source, watch }: Flagged) {
  const file = `data/tools/${key.split('/')[0]}.yml`;
  const gone = watch.what === 'gone';
  return {
    title: `[Source]: ${tool}'s ${source.title} ${gone ? 'dropped our quote' : 'changed near our quote'}`,
    body: [
      marker(key),
      gone
        ? `This quote's no longer on [${source.title}](${source.url}), as of ${watch.changed}:`
        : `The text around this quote on [${source.title}](${source.url}) changed on ${watch.changed}:`,
      '',
      `> ${source.quote}`,
      '',
      `We last read the page on ${source.read}. Until someone reads it again, the site flags every row that relies on it.`,
      '',
      `1. Read the page, and check whether it still means the same thing`,
      `2. Update the quote, the cells that use it and the \`read\` date in \`${file}\` (source \`${key.split('/')[1]}\`)`,
      `3. If the policy itself changed, add it to \`data/changes.yml\` too`,
      '',
      `This closes itself after the next check once \`read\` moves on.`
    ].join('\n')
  };
}

/** One open issue per changed source, closed again once it's been re-read */
export function syncIssues(flagged: Flagged[]) {
  const listed = gh(
    'issue',
    'list',
    '--label',
    LABEL,
    '--limit',
    '500',
    '--json',
    'number,title,body'
  );
  const open: Issue[] = JSON.parse(listed);
  const find = (key: string) => open.find(({ body }) => body.includes(marker(key)));

  for (const item of flagged) {
    const { title, body } = describe(item);
    const issue = find(item.key);
    if (!issue) gh('issue', 'create', '--label', LABEL, '--title', title, '--body', body);
    else if (issue.title !== title || issue.body !== body)
      gh('issue', 'edit', String(issue.number), '--title', title, '--body', body);
  }
  for (const { number, body } of open)
    if (!flagged.some(({ key }) => body.includes(marker(key))))
      gh(
        'issue',
        'close',
        String(number),
        '--comment',
        "The site isn't flagging this one any more, so closing."
      );
}
