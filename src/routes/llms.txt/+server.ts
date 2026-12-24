import { data, toolsOf, updated } from '#lib/server/data.ts';
import { absolute, site } from '#lib/site.ts';
import { answerFor, byId, planColumns, routeColumns, rowsOf, type Column } from '#lib/view.ts';

export const prerender = true;

// A plain summary for AI assistants and answer engines, following https://llmstxt.org
export const GET = () => {
  const fields = byId(data().fields);
  const link = (title: string, path: string, note: string) =>
    `- [${title}](${absolute(path)}): ${note}`;

  const summarise = (kind: 'assistant' | 'client', columns: Column[]) =>
    toolsOf(kind).map((tool) => {
      const rows = rowsOf(tool).map(({ plan, cells }) => {
        const answers = columns.flatMap((column) => {
          const answer = answerFor(column, cells, fields);
          return answer
            ? `${column.label.toLowerCase()}: ${[answer.label, answer.extra].filter(Boolean).join(', ')}`
            : [];
        });
        return `${plan ? `${plan.label} - ` : ''}${answers.join('; ')}`;
      });
      return link(tool.name, `/${tool.id}`, rows.join('. '));
    });

  const lines = [
    `# ${site.name}`,
    '',
    `> ${site.description}`,
    '',
    `Every answer is what the vendor says on its own pages, with a quote, a link and the day we read it. "Not stated" means the vendor's pages don't say. "No public offer found" means we read its pages and none offers zero retention, which isn't the same as the vendor saying no. There are no scores or rankings. Last read ${updated()}.`,
    '',
    '## Tools, by plan',
    '',
    ...summarise('assistant', planColumns),
    '',
    '## Tools that use your own key',
    '',
    ...summarise('client', routeColumns),
    '',
    '## Data',
    '',
    link(
      'Every tool',
      '/api/tools.json',
      'all answers, readings, quotes, sources and dates, as JSON'
    ),
    link('Policy changes', '/changes', 'when vendors changed their policies, with dates and links'),
    link('How we read the policies', '/methodology', 'what each answer means'),
    '',
    '## Optional',
    '',
    `- [Source on GitHub](${site.repo}): the code's MIT, and our readings are CC BY 4.0`,
    link('Corrections', '/corrections', 'how to report a mistake'),
    ''
  ];
  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  });
};
