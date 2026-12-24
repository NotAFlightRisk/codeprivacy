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

const idsOf = ({ key }: Flagged) => key.split('/');
const pageOf = (item: Flagged) => `${idsOf(item)[0]} ${item.source.url.split('#')[0]}`;

function describe(page: string, flagged: Flagged[]) {
  const [{ tool, source }] = flagged;
  const [id, url] = page.split(' ');
  const marker = `<!-- ${page} -->`;
  const quotes = flagged.flatMap((item) => [
    item.watch.what === 'gone'
      ? `\`${idsOf(item)[1]}\` went missing on ${item.watch.changed}:`
      : `The text around \`${idsOf(item)[1]}\` changed on ${item.watch.changed}:`,
    '',
    `> ${item.source.quote}`,
    ''
  ]);
  return {
    marker,
    title: `[Source]: ${tool} - ${source.title} has changed`,
    body: [
      marker,
      `[${source.title}](${url}) has changed since we read it on ${source.read}.`,
      '',
      ...quotes,
      'Until someone reads the page again, the site flags every row that relies on it.',
      '',
      '1. Read the page, and check whether it still means the same thing',
      `2. Update the quotes, the answers that use them and the \`read\` dates in \`data/tools/${id}.yml\``,
      '3. If the policy itself changed, add it to `data/changes.yml` too',
      '',
      'This closes itself after the next check, once the `read` dates have moved on.'
    ].join('\n')
  };
}

/** One issue per page that's changed, however many quotes it has on it */
export const issuesFor = (flagged: Flagged[]) =>
  [...Map.groupBy(flagged, pageOf)].map(([page, items]) => describe(page, items));

export function syncIssues(flagged: Flagged[]) {
  const labelled = ['--label', LABEL, '--limit', '500'];
  const open: Issue[] = JSON.parse(gh('issue', 'list', ...labelled, '--json', 'number,title,body'));
  const wanted = issuesFor(flagged);

  for (const { marker, title, body } of wanted) {
    const issue = open.find((issue) => issue.body.includes(marker));
    if (!issue) gh('issue', 'create', '--label', LABEL, '--title', title, '--body', body);
    else if (issue.title !== title || issue.body !== body)
      gh('issue', 'edit', String(issue.number), '--title', title, '--body', body);
  }

  const done = "The site isn't flagging this one any more, so closing.";
  for (const { number, body } of open)
    if (!wanted.some(({ marker }) => body.includes(marker)))
      gh('issue', 'close', String(number), '--comment', done);
}
