import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { Ajv2020, type ErrorObject } from 'ajv/dist/2020.js';
import { citations, cellsOf } from '#lib/data/build.ts';
import type { File } from '#lib/data/load.ts';
import { changesSchema, maxQuoteWords, toolSchema } from '#lib/data/schema.ts';
import type { Change, Field, RawTool } from '#lib/data/types.ts';

export interface Problem {
  file: string;
  line: number;
  path: string;
  message: string;
  warning?: boolean;
}

type Path = (string | number)[];
type Flag = (path: Path, message: string, warning?: boolean) => void;

const maxNoteWords = 30;
const blanks = new Set(['not-stated', 'no-offer']);
const wordsIn = (text: string) => text.trim().split(/\s+/).length;

export const onDomain = (url: string, domains: string[]) => {
  const { hostname } = new URL(url);
  return domains.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`));
};

const plain = ({ keyword, params, message, parentSchema }: ErrorObject) => {
  switch (keyword) {
    case 'additionalProperties':
      return `has "${params.additionalProperty}", which isn't a key we use here`;
    case 'required':
      return `needs ${params.missingProperty}`;
    case 'enum':
      return `should be one of ${params.allowedValues.join(', ')}`;
    case 'anyOf':
      return `should be a period like 30 days, or one of ${parentSchema!.anyOf[0].enum.join(', ')}`;
    case 'maxItems':
      return `has more than ${params.limit}, so keep the strongest`;
    case 'pattern':
      return `isn't in the right format (${params.pattern})`;
    default:
      return message ?? 'is invalid';
  }
};

const steps = (raw: unknown, pointer: string): Path => {
  let node = raw;
  return pointer
    .split('/')
    .slice(1)
    .map((step) => {
      const key = Array.isArray(node) ? Number(step) : step;
      node = (node as Record<string | number, unknown>)?.[key];
      return key;
    });
};

const flagger =
  (file: File, problems: Problem[]): Flag =>
  (path, message, warning = false) =>
    problems.push({ file: file.file, line: file.lineOf(path), path: path.join('.'), message, warning });

function checkShape(file: File, schema: object, flag: Flag, problems: Problem[]) {
  if (file.errors.length) {
    for (const { line, message } of file.errors)
      problems.push({ file: file.file, line, path: '', message: `isn't valid YAML: ${message}` });
    return false;
  }
  const validate = new Ajv2020({ allErrors: true, verbose: true }).compile(schema);
  if (validate(file.raw)) return true;
  // an anyOf reports each branch too, and only the sum of them helps
  for (const error of validate.errors!.filter(({ schemaPath }) => !/anyOf\/\d/.test(schemaPath)))
    flag(steps(file.raw, error.instancePath), plain(error));
  return false;
}

function checkTool(raw: RawTool, flag: Flag, today: string) {
  if (raw.kind === 'assistant' ? !raw.plans || raw.route : !raw.route || raw.plans)
    flag(['kind'], 'means an assistant has plans, and a client has a route');

  const ids = raw.plans?.map(({ id }) => id) ?? [];
  ids.forEach((id, at) => {
    if (ids.indexOf(id) !== at) flag(['plans', at, 'id'], 'is already used by another plan');
  });
  raw.plans?.forEach(({ trains, optout, retention, zdr }, at) => {
    const matters = ['default-on', 'not-stated'].includes(trains.value);
    if (matters && !optout) flag(['plans', at], 'needs optout, since this plan might train');
    if (!matters && optout) flag(['plans', at, 'optout'], "can go, there's nothing to opt out of");
    if (zdr.value === 'default' && !zdr.partial && retention.value !== 'none')
      flag(['plans', at, 'zdr'], "can't be on by default when the plan keeps things, unless it's partial");
  });

  for (const { path, cell } of cellsOf(raw)) {
    const blank = blanks.has(cell.value);
    if (!blank && !cell.sources) flag(path, 'needs a source');
    if (cell.sources && !cell.note) flag(path, 'needs a note, saying what the quote means');
    if (blank && !raw.looked?.length) flag(path, 'needs the pages you read listed under looked');
    if (cell.note && wordsIn(cell.note) > maxNoteWords)
      flag([...path, 'note'], `is over ${maxNoteWords} words`, true);
  }

  const cited = new Set(citations(raw));
  for (const id of cited)
    if (!raw.sources[id]) flag(['sources'], `has no "${id}", which something cites`);
  for (const [id, source] of Object.entries(raw.sources)) {
    const path = ['sources', id];
    if (!cited.has(id)) flag(path, "isn't cited anywhere, so it can go", true);
    if (!onDomain(source.url, raw.domains)) flag([...path, 'url'], "isn't on one of its domains");
    if (wordsIn(source.quote) > maxQuoteWords)
      flag([...path, 'quote'], `is ${wordsIn(source.quote)} words, and ${maxQuoteWords} is the most`);
    if (source.read > today) flag([...path, 'read'], 'is in the future');
    if (!source.archive && !source.by_hand)
      flag(path, 'has no archived copy yet, so run npm run archive', !source.read_from);
  }
}

export function check(
  fields: Field[],
  tools: File[],
  changes: File,
  { icons, today }: { icons: string; today: string }
): Problem[] {
  const problems: Problem[] = [];
  const schema = toolSchema(fields);

  for (const file of tools) {
    const flag = flagger(file, problems);
    if (!checkShape(file, schema, flag, problems)) continue;
    checkTool(file.raw as RawTool, flag, today);
    if (!existsSync(join(icons, `${file.id}.svg`))) flag(['name'], `needs static/icons/${file.id}.svg`);
  }

  const flag = flagger(changes, problems);
  if (checkShape(changes, changesSchema, flag, problems))
    (changes.raw as Change[]).forEach(({ tool, url, date, quote }, at) => {
      const raw = tools.find(({ id }) => id === tool)?.raw as RawTool | undefined;
      if (!raw) return flag([at, 'tool'], `"${tool}" isn't one of our tools`);
      if (raw.domains && !onDomain(url, raw.domains)) flag([at, 'url'], "isn't on the tool's domains");
      if (date > today) flag([at, 'date'], "is in the future - it hasn't happened yet");
      if (quote && wordsIn(quote) > maxQuoteWords) flag([at, 'quote'], `is over ${maxQuoteWords} words`);
    });

  return problems.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
}
