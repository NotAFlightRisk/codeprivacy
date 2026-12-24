export const kinds = ['assistant', 'client'] as const;
export const planTypes = ['individual', 'team', 'enterprise'] as const;
export const prices = ['free', 'paid', 'quote'] as const;
export const planFields = ['trains', 'optout', 'retention', 'zdr'] as const;
export const routeFields = ['path', 'keeps', 'telemetry'] as const;

export type Kind = (typeof kinds)[number];
export type PlanType = (typeof planTypes)[number];
export type Price = (typeof prices)[number];
export type PlanField = (typeof planFields)[number];
export type RouteField = (typeof routeFields)[number];
export type FieldId = PlanField | RouteField;
export type Tone = 'trains' | 'clear' | 'choice' | 'unknown';

export interface Option {
  label: string;
  short?: string;
  meaning: string;
  tone?: Tone;
}

export interface Field {
  id: FieldId;
  label: string;
  question: string;
  period?: boolean;
  partial?: Option;
  options: Record<string, Option>;
}

export interface Claim {
  value: string;
  sources?: string[];
}

export interface Cell extends Claim {
  partial?: true;
  note?: string;
  conflict?: Claim;
}

export interface Plan {
  id: string;
  label: string;
  type: PlanType;
  price: Price;
  closed?: boolean;
  trains: Cell;
  optout?: Cell;
  retention: Cell;
  zdr: Cell;
}

export type Route = Record<RouteField, Cell>;

export interface Source {
  url: string;
  title: string;
  quote: string;
  read: string;
  read_from?: 'archive';
  /** the daily check can't see it, so a person has to */
  by_hand?: true;
  archive?: string;
}

export interface Gotcha {
  text: string;
  sources: string[];
}

/** A tool's YAML file, as written */
export interface RawTool {
  name: string;
  formerly?: string;
  vendor: string;
  kind: Kind;
  site: string;
  domains: string[];
  plans?: Plan[];
  route?: Route;
  gotchas?: Gotcha[];
  looked?: string[];
  sources: Record<string, Source>;
}

export interface Freshness {
  read: string;
  found?: string;
  changed?: string;
  unwatched?: string;
  by_hand?: boolean;
}

export interface SourceView extends Source, Omit<Freshness, 'read' | 'by_hand'> {
  id: string;
  captured?: string;
}

export interface PlanView extends Plan {
  fresh: Freshness;
}

/** A tool as the site shows it, with what the daily check found */
export interface Tool extends Omit<RawTool, 'plans' | 'sources'> {
  id: string;
  plans: PlanView[];
  sources: Record<string, SourceView>;
  fresh: Freshness;
}

export interface Dataset {
  built: string;
  fields: Field[];
  tools: Tool[];
  changes: Change[];
}

/** What the daily check has seen of one source since a person last read it */
export interface Watch {
  read: string;
  hash?: string;
  found?: string;
  changed?: string;
  what?: 'gone' | 'around';
  failed?: { since: string; last: string; days: number; why: string };
}

export interface Status {
  checked: string;
  sources: Record<string, Watch>;
}

export interface Change {
  date: string;
  tool: string;
  kind: 'policy' | 'correction';
  title: string;
  summary: string;
  url: string;
  source: string;
  quote?: string;
  /** an archived copy of how the page read until then */
  before?: string;
  asked_by?: string;
}
