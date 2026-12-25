import { describe, expect, it } from 'vitest';
import { allows, parseRobots } from '../scripts/source/fetch.ts';
import { issuesFor } from '../scripts/source/issues.ts';
import { judge, locate } from '../scripts/source/page.ts';
import { next } from '../scripts/source/status.ts';
import { source } from './fixtures.ts';

const page = (section: string, rest = '') =>
  `<h2>Training</h2><p>${section}</p><h2>Other</h2><p>${rest}</p>`;
const quote = "We don't train on your code";

describe('locate', () => {
  it('looks past tags, curly quotes and odd spacing', () => {
    const html = page('We don&rsquo;t\n  <b>train</b> on&nbsp;your <a href="/x">code</a>.');
    expect(locate(quote, html).found).toBe(true);
  });

  it('misses a quote with a word changed', () => {
    expect(locate(quote, page("We don't always train on your code")).found).toBe(false);
  });

  it('finds words that only live in a script', () => {
    const apostrophe = ['\\', 'u0027'].join('');
    const html = `<script>self.data = "We don${apostrophe}t [train](/docs) on your code"</script>`;
    expect(locate(quote, html)).toEqual({ found: true });
  });

  it('only minds changes in its own section', () => {
    const hash = (html: string) => {
      const sighting = locate(quote, html);
      return sighting.found && sighting.hash;
    };
    const before = hash(page(quote));
    expect(hash(page(quote, 'Something new.'))).toBe(before);
    expect(hash(page(`${quote}, unless you're on Free`))).not.toBe(before);
    expect(hash(page(`Updated: 3 days ago ${quote}`))).toBe(before);
    const stamped = (day: number) => hash(page(`Last updated December ${day}, 2026. ${quote}`));
    expect(stamped(18)).toBe(stamped(23));
    const status = (now: string) => hash(`<p>${quote}</p><footer>Status: ${now}</footer>`);
    expect(status('Normal')).toBe(status('Degraded'));
  });
});

describe('judge', () => {
  const type = 'text/html';

  it('calls a quote gone when the page reads differently, or was taken down', () => {
    const body = page('We train on some of your code. '.repeat(20));
    expect(judge({ body, type }, quote)).toEqual({ found: false });
    expect(judge({ failed: 'HTTP 404', status: 404 }, quote)).toEqual({ found: false });
  });

  it("doesn't call it gone when the page wouldn't let us read it", () => {
    const body = '<title>Just a moment</title><p>Checking your browser</p>';
    expect(judge({ body, type }, quote)).toHaveProperty('failed');
    expect(judge({ failed: 'HTTP 403', status: 403 }, quote)).toEqual({ failed: 'HTTP 403' });
  });
});

describe('next', () => {
  const read = '2026-12-01';
  const seen = { read, hash: 'a', found: '2026-12-02' };

  it('dates a quote each day it turns up', () => {
    expect(next(seen, { found: true, hash: 'a' }, read, '2026-12-03')).toEqual({
      ...seen,
      found: '2026-12-03'
    });
  });

  it('keeps the day a quote first went missing', () => {
    const gone = next(seen, { found: false }, read, '2026-12-03');
    expect(gone).toEqual({ ...seen, changed: '2026-12-03', what: 'gone' });
    expect(next(gone, { found: false }, read, '2026-12-04')).toEqual(gone);
  });

  it('spots the words around a quote changing', () => {
    expect(next(seen, { found: true, hash: 'b' }, read, '2026-12-03')).toEqual({
      ...seen,
      found: '2026-12-03',
      changed: '2026-12-03',
      what: 'around'
    });
  });

  it("spots a quote that's only left in the page's code", () => {
    expect(next(seen, { found: true }, read, '2026-12-03')).toMatchObject({ what: 'around' });
  });

  it('clears itself once the page goes back to how it was', () => {
    const gone = next(seen, { found: false }, read, '2026-12-03');
    expect(next(gone, { found: true, hash: 'a' }, read, '2026-12-04')).toEqual({
      ...seen,
      found: '2026-12-04'
    });
  });

  it('counts days of failing, not tries, and never calls it a change', () => {
    const once = next(seen, { failed: 'HTTP 403' }, read, '2026-12-03');
    const again = next(once, { failed: 'HTTP 403' }, read, '2026-12-03');
    const later = next(again, { failed: 'HTTP 403' }, read, '2026-12-04');
    expect(again.failed?.days).toBe(1);
    expect(later).toEqual({
      ...seen,
      failed: { since: '2026-12-03', last: '2026-12-04', days: 2, why: 'HTTP 403' }
    });
  });

  it("doesn't call a quote gone when we've never been able to see it", () => {
    expect(next(undefined, { found: false }, read, '2026-12-03')).toEqual({
      read,
      failed: { since: '2026-12-03', last: '2026-12-03', days: 1, why: "can't see the quote" }
    });
  });

  it('starts afresh once the page has been read again', () => {
    const changed = { ...seen, changed: '2026-12-03', what: 'gone' } as const;
    expect(next(changed, { found: true, hash: 'c' }, '2026-12-05', '2026-12-06')).toEqual({
      read: '2026-12-05',
      hash: 'c',
      found: '2026-12-06'
    });
  });
});

describe('issuesFor', () => {
  const flag = (key: string, url: string, what: 'gone' | 'around') => ({
    key,
    tool: 'Example Code',
    source: source({ url, quote: `the quote for ${key}` }),
    watch: { read: '2026-12-01', changed: '2026-12-03', what }
  });

  it('opens one issue for a page, with every quote that changed on it', () => {
    const issues = issuesFor([
      flag('example/training', 'https://example.com/terms#training', 'gone'),
      flag('example/opt-out', 'https://example.com/terms', 'around'),
      flag('example/kept', 'https://example.com/privacy', 'around')
    ]);
    expect(issues).toHaveLength(2);
    expect(issues[0].body).toContain('`training` went missing on 2026-12-03');
    expect(issues[0].body).toContain('> the quote for example/opt-out');
    expect(issues[0].body).not.toContain('example/kept');
  });
});

describe('robots.txt', () => {
  const rules = parseRobots(
    'User-agent: *\nDisallow: /private\nAllow: /private/policy\n\nUser-agent: OtherBot\nDisallow: /'
  );

  it('follows the longest rule that matches', () => {
    expect(allows(rules, '/terms')).toBe(true);
    expect(allows(rules, '/private/notes')).toBe(false);
    expect(allows(rules, '/private/policy')).toBe(true);
  });

  it('follows our own group over the one for everybody', () => {
    const ours = parseRobots('User-agent: *\nDisallow:\n\nUser-agent: CodePrivacy\nDisallow: /');
    expect(allows(ours, '/terms')).toBe(false);
  });
});
