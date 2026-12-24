import { loadChanges, loadFields, loadStatus, loadTools } from '#lib/data/load.ts';
import {
  planFields,
  routeFields,
  type Cell,
  type Dataset,
  type FieldId,
  type Freshness,
  type RawTool,
  type Source,
  type SourceView,
  type Status,
  type Tool,
  type Watch
} from '#lib/data/types.ts';

// how many days running a page has to fail before we say it isn't being watched
const patience = 3;

type Cells = Partial<Record<FieldId, Cell>>;

const listCells = (cells: Cells) =>
  [...planFields, ...routeFields].flatMap((id) => (cells[id] ? [{ id, cell: cells[id] }] : []));

/** Every cell in a file, with the path to it */
export const cellsOf = ({ plans = [], route }: Pick<RawTool, 'plans' | 'route'>) => [
  ...plans.flatMap((plan, at) =>
    listCells(plan).map(({ id, cell }) => ({ path: ['plans', at, id], cell }))
  ),
  ...listCells(route ?? {}).map(({ id, cell }) => ({ path: ['route', id], cell }))
];

const citedBy = ({ sources = [], conflict }: Cell) => [...sources, ...(conflict?.sources ?? [])];

export const citations = (raw: Pick<RawTool, 'plans' | 'route' | 'gotchas'>) => [
  ...cellsOf(raw).flatMap(({ cell }) => citedBy(cell)),
  ...(raw.gotchas ?? []).flatMap(({ sources }) => sources)
];

const earliest = (dates: (string | undefined)[]) =>
  dates.filter((date): date is string => Boolean(date)).sort()[0];

/** A row's only as fresh as its stalest source */
export function freshness(sources: Freshness[]): Freshness {
  const seen = sources.filter(({ by_hand }) => !by_hand).map(({ found }) => found);
  return {
    read: earliest(sources.map(({ read }) => read)),
    by_hand: !seen.length,
    found: seen.every(Boolean) ? earliest(seen) : undefined,
    changed: earliest(sources.map(({ changed }) => changed)),
    unwatched: earliest(sources.map(({ unwatched }) => unwatched))
  };
}

function viewSource(id: string, source: Source, watch?: Watch): SourceView {
  // what the check saw before the last reading says nothing about this one
  const current = !source.by_hand && watch?.read === source.read;
  const { found, changed, failed } = current ? watch : ({} as Partial<Watch>);
  const stamp = source.archive?.match(/\/web\/(\d{4})(\d\d)(\d\d)/);
  return {
    ...source,
    id,
    found,
    changed,
    unwatched: failed && failed.days >= patience ? failed.since : undefined,
    captured: stamp?.slice(1).join('-')
  };
}

export function buildTool(id: string, raw: RawTool, status: Status): Tool {
  const sources = Object.fromEntries(
    Object.entries(raw.sources).map(([key, source]) => [
      key,
      viewSource(key, source, status.sources[`${id}/${key}`])
    ])
  );
  const overall = freshness(Object.values(sources));
  const freshFor = (cells: Cells) => {
    const cited = listCells(cells).flatMap(({ cell }) => citedBy(cell));
    return cited.length ? freshness(cited.map((key) => sources[key])) : overall;
  };
  const looked = [...(raw.looked ?? []), ...Object.values(raw.sources).map(({ url }) => url)];
  return {
    ...raw,
    id,
    sources,
    looked: [...new Set(looked)],
    plans: (raw.plans ?? []).map((plan) => ({ ...plan, fresh: freshFor(plan) })),
    fresh: raw.route ? freshFor(raw.route) : overall
  };
}

// anything you can't sign up for any more goes to the bottom
const isShut = ({ plans }: Tool) => plans.length > 0 && plans.every(({ closed }) => closed);

export function dataset(today = new Date()): Dataset {
  const status = loadStatus();
  return {
    built: today.toISOString().slice(0, 10),
    fields: loadFields(),
    tools: loadTools()
      .map(({ id, raw }) => buildTool(id, raw as RawTool, status))
      .sort((a, b) => Number(isShut(a)) - Number(isShut(b)) || a.name.localeCompare(b.name, 'en')),
    changes: loadChanges().sort((a, b) => b.date.localeCompare(a.date))
  };
}
