import { planTypes, type PlanType, type PlanView, type Tool } from '#lib/data/types.ts';

export interface Filters {
  training?: 'off' | 'default';
  zero: boolean;
  type?: PlanType;
}

export const noFilters = (): Filters => ({ zero: false });

const zeroOnOffer = new Set(['default', 'self-serve', 'approval', 'contract']);
const offByDefault = new Set(['never', 'opt-in']);
const canBuy = ({ price, closed }: PlanView) => price !== 'free' && !closed;
const mightTrain = ({ trains }: PlanView) =>
  !offByDefault.has(trains.value) || trains.conflict?.value === 'default-on';

export const isFiltered = ({ training, zero, type }: Filters) => Boolean(training || zero || type);

/** The tools with a plan that fits, and only those plans */
export const applyFilters = (tools: Tool[], { training, zero, type }: Filters): Tool[] =>
  tools.flatMap((tool) => {
    if (training === 'off' && tool.plans.some(mightTrain)) return [];
    const plans = tool.plans.filter(
      (plan) =>
        (training !== 'default' || (plan.trains.value === 'default-on' && canBuy(plan))) &&
        (!zero || zeroOnOffer.has(plan.zdr.value)) &&
        (!type || plan.type === type)
    );
    return plans.length ? [{ ...tool, plans }] : [];
  });

export function toQuery({ training, zero, type }: Filters) {
  const query = new URLSearchParams();
  if (training) query.set('training', training);
  if (zero) query.set('zero', 'yes');
  if (type) query.set('plan', type);
  return query.size ? `?${query}` : '';
}

export function fromQuery(search: string): Filters {
  const query = new URLSearchParams(search);
  const training = query.get('training');
  return {
    training: training === 'off' || training === 'default' ? training : undefined,
    zero: query.get('zero') === 'yes',
    type: planTypes.find((type) => type === query.get('plan'))
  };
}
