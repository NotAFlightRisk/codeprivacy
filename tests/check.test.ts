import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { check } from '#lib/data/check.ts';
import { loadFields } from '#lib/data/load.ts';
import type { Change, RawTool } from '#lib/data/types.ts';
import { asFile, plan, source, today, tool } from './fixtures.ts';

const icons = join(import.meta.dirname, '../static/icons');
const problems = (given: Partial<RawTool>, changes: Partial<Change>[] = []) =>
  check(loadFields(), [asFile(tool(given), 'cursor')], asFile(changes, 'changes'), { icons, today })
    .filter(({ warning }) => !warning)
    .map(({ path, message }) => `${path} ${message}`);

const change = {
  date: '2026-12-01',
  tool: 'cursor',
  kind: 'policy',
  title: 'It trains now',
  summary: 'Example says it trains by default.',
  url: 'https://example.com/blog',
  source: 'Example blog'
} as const;

const training = (given: Parameters<typeof source>[0]) => ({
  sources: { training: source(given) }
});
const trainsNever = { value: 'never', note: 'No.', sources: ['training'] };
const zeroByDefault = { value: 'default', note: 'It keeps nothing.', sources: ['training'] };

describe('check', () => {
  it("has nothing to say about a file that's fine", () => {
    expect(problems({}, [change])).toEqual([]);
  });

  it.each<[string, Partial<RawTool>, string]>([
    ["somebody else's site", training({ url: 'https://notexample.com/' }), "isn't on one of its"],
    ['a quote over 30 words', training({ quote: 'word '.repeat(31) }), 'is 31 words'],
    ['a reading from the future', training({ read: '2027-01-01' }), 'is in the future'],
    ['no source', { plans: [plan({ retention: { value: '30 days' } })] }, 'needs a source'],
    ['a made-up answer', { plans: [plan({ retention: { value: 'ages' } })] }, 'should be a period'],
    ['a blank with no pages read', { looked: undefined }, 'needs the pages you read'],
    ['training with no opt-out', { plans: [plan({ optout: undefined })] }, 'needs optout'],
    ['a pointless opt-out', { plans: [plan({ trains: trainsNever })] }, 'nothing to opt out of'],
    ['zero retention that keeps things', { plans: [plan({ zdr: zeroByDefault })] }, 'keeps things'],
    ['a source that went missing', { sources: { other: source() } }, 'has no "training"'],
    ['a client with plans', { kind: 'client' }, 'a client has a route']
  ])('turns down %s', (_, given, expected) => {
    expect(problems(given).join('\n')).toContain(expected);
  });

  it('allows zero retention by default when only the model provider has it', () => {
    expect(problems({ plans: [plan({ zdr: { ...zeroByDefault, partial: true } })] })).toEqual([]);
  });

  it("turns down a change for a tool we don't have, or announced somewhere else", () => {
    expect(problems({}, [{ ...change, tool: 'nope' }]).join()).toContain("isn't one of our tools");
    expect(problems({}, [{ ...change, url: 'https://news.com/' }]).join()).toContain('domains');
  });
});
