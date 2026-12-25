import { createHash } from 'node:crypto';
import { Parser } from 'htmlparser2';
import type { Page } from './fetch.ts';
import type { Outcome } from './status.ts';

const HEADING = '\u{241E}';
const MAX_SECTION = 4000;
const AROUND = 1500;
// less text than this is a bot check, or a page that's all JavaScript
const BARE = 500;
const removed = [404, 410];
const skipped = new Set(['script', 'style', 'noscript', 'template', 'svg', 'footer']);
// "Last updated 3 days ago" or on a date, which moves when the words around it don't
const ago = /(over |about )?(an? |\d+ )?(minute|hour|day|week|month|year)s? ago/;
const dated = /[a-z]+ \d{1,2}, \d{4}|\d{1,2} [a-z]+ \d{4}|\d{4}-\d\d-\d\d/;
const drifting = new RegExp(`updated:? (on )?(${ago.source}|${dated.source})`, 'g');

/** Lower case, straight quotes and no spaces or markdown, so only the words have to match */
export const squash = (text: string) =>
  text
    .normalize('NFKC')
    .replace(/[\u{2018}\u{2019}\u{201B}\u{02BC}]/gu, "'")
    .replace(/[\u{201C}\u{201D}\u{201E}]/gu, '"')
    .replace(/[\u{2010}-\u{2015}]/gu, '-')
    .replace(/[\u{200B}-\u{200D}\u{FEFF}\u{00AD}]/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(drifting, '')
    .replace(/[ *_`\\]+/g, '');

/** A page's visible words, with a marker where each heading starts */
export function pageText(body: string, type = 'text/html') {
  if (!/html/.test(type) && !/^\s*</.test(body))
    return body.replace(/^#+ /gm, HEADING).replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
  const words: string[] = [];
  let hidden = 0;
  const parser = new Parser({
    onopentag(name) {
      if (skipped.has(name)) hidden++;
      if (/^h[1-6]$/.test(name)) words.push(HEADING);
    },
    ontext(text) {
      if (!hidden) words.push(text);
    },
    onclosetag(name) {
      if (skipped.has(name)) hidden--;
      words.push(' ');
    }
  });
  parser.end(body);
  return words.join('');
}

/** Everything in the HTML, script payloads included, for sites that ship their text in one */
export const rawText = (body: string) =>
  body
    .replace(/\\u([0-9a-f]{4})/gi, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .replace(/\\[nrt]/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/&(quot|#34|#x22);/g, '"')
    .replace(/&(#39|#x27|apos|rsquo);/g, "'")
    .replace(/&(nbsp|#160);/g, ' ')
    .replace(/&amp;/g, '&');

const hashOf = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 16);

function sectionAround(text: string, at: number, length: number) {
  const start = text.lastIndexOf(HEADING, at) + 1;
  const next = text.indexOf(HEADING, at + length);
  const end = next === -1 ? text.length : next;
  return end - start <= MAX_SECTION
    ? text.slice(start, end)
    : text.slice(Math.max(start, at - AROUND), Math.min(end, at + length + AROUND));
}

export type Sighting = { found: true; hash?: string } | { found: false };

/** Whether a quote's still on the page, and a hash of the section it sits in */
export function locate(quote: string, body: string, type?: string): Sighting {
  const wanted = squash(quote);
  const text = squash(pageText(body, type));
  const at = text.indexOf(wanted);
  if (at !== -1) return { found: true, hash: hashOf(sectionAround(text, at, wanted.length)) };
  return { found: squash(rawText(body)).includes(wanted) };
}

/** What a page says about a quote, where one we couldn't read says nothing */
export function judge(page: Page, quote: string): Outcome {
  if ('failed' in page)
    return removed.includes(page.status ?? 0) ? { found: false } : { failed: page.failed };
  const sighting = locate(quote, page.body, page.type);
  const bare = pageText(page.body, page.type).trim().length < BARE;
  return !sighting.found && bare ? { failed: 'came back empty' } : sighting;
}
