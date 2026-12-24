import { data } from '#lib/server/data.ts';
import { absolute, site } from '#lib/site.ts';

export const prerender = true;

const escape = (text: string) => text.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`);
const tag = (name: string, text: string) => `<${name}>${escape(text)}</${name}>`;
const stamp = (date: string) => new Date(date).toUTCString();

export const GET = () => {
  const { changes, tools } = data();
  const nameOf = (id: string) => tools.find((tool) => tool.id === id)?.name ?? id;

  const items = changes.map(({ date, tool, title, summary, url, source, quote }) => {
    const quoted = quote ? `<blockquote>${escape(quote)}</blockquote>` : '';
    const html = `<p>${escape(summary)}</p>${quoted}<p><a href="${escape(url)}">${escape(source)}</a></p>`;
    return [
      '<item>',
      tag('title', title),
      tag('category', nameOf(tool)),
      tag('link', absolute(`/${tool}#changes`)),
      `<guid isPermaLink="false">${escape(`${date}/${tool}/${title}`)}</guid>`,
      tag('pubDate', stamp(date)),
      tag('description', html),
      '</item>'
    ].join('');
  });

  const feed = [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>',
    tag('title', `${site.name} policy changes`),
    tag('link', absolute('/changes')),
    `<atom:link href="${absolute('/rss.xml')}" rel="self" type="application/rss+xml"/>`,
    tag('description', 'When AI coding tools changed their policies on your code'),
    tag('language', 'en-GB'),
    ...items,
    '</channel></rss>'
  ];
  return new Response(feed.join('\n'), { headers: { 'Content-Type': 'application/rss+xml' } });
};
