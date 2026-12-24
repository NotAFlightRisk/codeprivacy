import type {
  Cell,
  Field,
  FieldId,
  Freshness,
  Option,
  PlanType,
  PlanView,
  Tool
} from '#lib/data/types.ts';

export type Fields = Record<FieldId, Field>;

export interface Column {
  id: string;
  label: string;
  /** what it's called inside each cell on a phone, where there's no header */
  short: string;
  /** what the second line of each answer is about */
  extra?: string;
  fields: FieldId[];
}

/** One line of the table, a plan or a whole client */
export interface Row {
  id: string;
  plan?: PlanView;
  cells: Partial<Record<FieldId, Cell>>;
  fresh: Freshness;
}

export const planColumns: Column[] = [
  { id: 'trains', label: 'Trains on your code', short: 'Training', fields: ['trains'] },
  { id: 'optout', label: 'Who can opt out', short: 'Opt out', fields: ['optout'] },
  {
    id: 'kept',
    label: 'Kept for',
    short: 'Kept',
    extra: 'and zero retention',
    fields: ['retention', 'zdr']
  }
];

export const routeColumns: Column[] = [
  { id: 'path', label: 'Where your code goes', short: 'Code goes', fields: ['path'] },
  { id: 'keeps', label: 'What the client keeps', short: 'It keeps', fields: ['keeps'] },
  { id: 'telemetry', label: 'Usage data', short: 'Usage data', fields: ['telemetry'] }
];

export const planTypeNames: Record<PlanType, string> = {
  individual: 'Individual',
  team: 'Team',
  enterprise: 'Enterprise'
};

/** What sort of plan it is, unless its name already says so */
export const planNote = ({ label, type, closed }: PlanView) => {
  if (closed) return 'Closed to new customers';
  return label.toLowerCase().includes(type) ? undefined : planTypeNames[type];
};

export const byId = (fields: Field[]) =>
  Object.fromEntries(fields.map((field) => [field.id, field])) as Fields;

/** What an answer's called and means. A period like "30 days" is its own label */
export function optionOf(field: Field, { value, partial }: Cell): Option {
  const option = field.options[value] ?? { label: value, meaning: '' };
  if (!partial || !field.partial) return option;
  const limit = ` (${field.partial.label.toLowerCase()})`;
  return { ...option, label: option.label + limit, short: option.short && option.short + limit };
}

/** A column's answer in as few words as it takes */
export function answerFor({ fields: ids }: Column, cells: Row['cells'], fields: Fields) {
  const [main, extra] = ids.map((id) => cells[id] && optionOf(fields[id], cells[id]));
  if (!main) return;
  if (cells[ids[0]]?.conflict) return { ...main, extra: 'its pages disagree' };
  if (cells.zdr?.conflict && extra)
    return { ...main, extra: 'its pages disagree on zero retention' };
  const obvious = cells.retention?.value === 'none' && cells.zdr?.value === 'default';
  return { ...main, extra: obvious ? undefined : extra?.short };
}

export const rowsOf = (tool: Tool): Row[] =>
  tool.route
    ? [{ id: tool.id, cells: tool.route, fresh: tool.fresh }]
    : tool.plans.map((plan) => ({
        id: `${tool.id}/${plan.id}`,
        plan,
        cells: plan,
        fresh: plan.fresh
      }));

/** How we read an answer, and which plans that goes for */
export interface Reading {
  note?: string;
  plans: string[];
}

/** Each different answer a tool gives to one question, with plans that share a quote together */
export function answersTo(tool: Tool, field: Field) {
  const given = rowsOf(tool).flatMap(({ plan, cells }) => {
    const cell = cells[field.id];
    return cell ? [{ cell, plan: plan?.label }] : [];
  });
  const plansOf = (group: typeof given) => group.flatMap(({ plan }) => plan ?? []);
  const answers = Map.groupBy(given, ({ cell: { note, ...rest } }) => JSON.stringify(rest));
  return [...answers.values()].map((group) => ({
    cell: group[0].cell,
    option: optionOf(field, group[0].cell),
    plans: plansOf(group),
    readings: [...Map.groupBy(group, ({ cell }) => cell.note)].map(([note, sharing]): Reading => ({
      note,
      plans: plansOf(sharing)
    }))
  }));
}
