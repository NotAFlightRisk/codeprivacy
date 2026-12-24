import { describe, expect, it } from 'vitest';
import { buildTool } from '#lib/data/build.ts';
import type { Plan } from '#lib/data/types.ts';
import { applyFilters, fromQuery, noFilters, toQuery } from '#lib/filters.ts';
import { plan, tool } from './fixtures.ts';

const never = { trains: { value: 'never' }, optout: undefined };
const withPlans = (id: string, ...plans: Partial<Plan>[]) =>
  buildTool(id, tool({ plans: plans.map((given, at) => plan({ id: `${at}`, ...given })) }), {
    checked: '',
    sources: {}
  });

const tools = [
  withPlans(
    'clean',
    { ...never, trains: { value: 'opt-in' } },
    { ...never, type: 'enterprise', zdr: { value: 'contract' } }
  ),
  withPlans('mixed', { price: 'free' }, {}, { ...never, type: 'enterprise' }),
  withPlans('free-only', { price: 'free' }, { ...never, zdr: { value: 'refused' } }),
  withPlans('gone', { closed: true })
];
const shown = (given: Partial<ReturnType<typeof noFilters>>) =>
  applyFilters(tools, { ...noFilters(), ...given }).map(({ id, plans }) => [
    id,
    plans.map((each) => each.id)
  ]);

describe('applyFilters', () => {
  it('shows everything with no filters on', () => {
    expect(applyFilters(tools, noFilters())).toEqual(tools);
  });

  it('only counts a tool as off by default when every plan is', () => {
    expect(shown({ training: 'off' })).toEqual([['clean', ['0', '1']]]);
  });

  it("doesn't count it when the vendor's own pages disagree", () => {
    const trains = { value: 'opt-in', conflict: { value: 'default-on', sources: ['training'] } };
    const unsure = withPlans('unsure', { trains, optout: undefined });
    expect(applyFilters([unsure], { ...noFilters(), training: 'off' })).toEqual([]);
  });

  it('leaves out free and closed plans when asked what trains on a plan you can buy', () => {
    expect(shown({ training: 'default' })).toEqual([['mixed', ['1']]]);
  });

  it("doesn't count a refusal or a missing offer as zero retention", () => {
    expect(shown({ zero: true })).toEqual([['clean', ['1']]]);
  });

  it('needs one plan to match all of it', () => {
    expect(shown({ training: 'default', type: 'enterprise' })).toEqual([]);
  });
});

describe('the address', () => {
  it('brings the same filters back', () => {
    const filters = { training: 'default', zero: true, type: 'team' } as const;
    expect(fromQuery(toQuery(filters))).toEqual(filters);
  });

  it('ignores values it never wrote', () => {
    expect(fromQuery('?training=maybe&zero=1&plan=family')).toEqual(noFilters());
  });

  it('stays clean with no filters on', () => {
    expect(toQuery(noFilters())).toBe('');
  });
});
