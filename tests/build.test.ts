import { describe, expect, it } from 'vitest';
import { buildTool } from '#lib/data/build.ts';
import { loadFields } from '#lib/data/load.ts';
import type { Cell, Source, Watch } from '#lib/data/types.ts';
import { answerFor, answersTo, byId, planColumns } from '#lib/view.ts';
import { plan, source, today, tool } from './fixtures.ts';

const build = (sources: Record<string, Partial<Source>>, watched: Record<string, Watch> = {}) => {
  const cited = { value: 'default-on', note: 'It trains.', sources: Object.keys(sources) };
  const raw = tool({
    plans: [plan({ trains: cited, optout: undefined, retention: { value: 'not-stated' } })],
    sources: Object.fromEntries(Object.entries(sources).map(([id, given]) => [id, source(given)]))
  });
  const status = Object.entries(watched).map(([id, watch]) => [`example/${id}`, watch]);
  return buildTool('example', raw, { checked: today, sources: Object.fromEntries(status) });
};

describe('how fresh a row is', () => {
  it('goes by the source that was read longest ago', () => {
    const { plans } = build({ old: { read: '2026-11-01' }, recent: {} });
    expect(plans[0].fresh.read).toBe('2026-11-01');
  });

  it("isn't checked until all of its quotes have been", () => {
    const found = { read: today, found: today };
    expect(build({ one: {}, two: {} }, { one: found }).plans[0].fresh.found).toBeUndefined();
    expect(build({ one: {}, two: {} }, { one: found, two: found }).plans[0].fresh.found).toBe(
      today
    );
  });

  it("doesn't wait for a source that's checked by hand", () => {
    const found = { read: today, found: today };
    const before = { read: today, changed: today };
    const { fresh } = build({ one: {}, two: { by_hand: true } }, { one: found, two: before })
      .plans[0];
    expect(fresh.found).toBe(today);
    expect(fresh.changed).toBeUndefined();
  });

  it('flags a changed source, until somebody reads it again', () => {
    const watched = { one: { read: '2026-12-01', changed: '2026-12-20' } };
    expect(build({ one: { read: '2026-12-01' } }, watched).plans[0].fresh.changed).toBe(
      '2026-12-20'
    );
    expect(build({ one: { read: '2026-12-21' } }, watched).plans[0].fresh.changed).toBeUndefined();
  });

  it("only gives up on a page that's failed three days running", () => {
    const failing = (days: number) =>
      build(
        { one: {} },
        { one: { read: today, failed: { since: today, last: today, days, why: 'HTTP 403' } } }
      ).plans[0].fresh.unwatched;
    expect(failing(2)).toBeUndefined();
    expect(failing(3)).toBe(today);
  });
});

describe('answerFor', () => {
  const kept = planColumns.find(({ id }) => id === 'kept')!;
  const extraFor = (zdr: Cell) => answerFor(kept, plan({ zdr }), byId(loadFields()))?.extra;

  it('says when zero retention only covers the model provider', () => {
    expect(extraFor({ value: 'default' })).toBe('zero retention by default');
    expect(extraFor({ value: 'default', partial: true })).toBe(
      'zero retention by default (model provider only)'
    );
  });
});

describe('answersTo', () => {
  it('puts plans that share a quote together, and keeps each reading apart', () => {
    const says = (note: string) => ({ value: 'default-on', note, sources: ['training'] });
    const plans = [
      plan({ id: 'free', label: 'Free', trains: says('No way out.') }),
      plan({ id: 'pro', label: 'Pro', trains: says('You can opt out.') }),
      plan({ id: 'max', label: 'Max', trains: says('You can opt out.') }),
      plan({ id: 'work', label: 'Work', trains: { value: 'not-stated' } })
    ];
    const built = buildTool('example', tool({ plans }), { checked: today, sources: {} });
    const trains = loadFields().find(({ id }) => id === 'trains')!;
    expect(answersTo(built, trains).map(({ plans, readings }) => ({ plans, readings }))).toEqual([
      {
        plans: ['Free', 'Pro', 'Max'],
        readings: [
          { note: 'No way out.', plans: ['Free'] },
          { note: 'You can opt out.', plans: ['Pro', 'Max'] }
        ]
      },
      { plans: ['Work'], readings: [{ note: undefined, plans: ['Work'] }] }
    ]);
  });
});
