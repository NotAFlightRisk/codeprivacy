import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { isMap, isSeq, LineCounter, parse, parseDocument, type Node } from 'yaml';
import type { Change, Field, Status } from '#lib/data/types.ts';

export const dataDir = resolve('data');

type Path = (string | number)[];

export interface File {
  id: string;
  file: string;
  raw: unknown;
  errors: { line: number; message: string }[];
  lineOf: (path: Path) => number;
}

/** A YAML file, with a way to find which line anything in it is on */
export function readYaml(file: string): File {
  const lines = new LineCounter();
  const doc = parseDocument(readFileSync(file, 'utf8'), { lineCounter: lines });

  const lineOf = (path: Path) => {
    let node: unknown = doc.contents;
    let offset = 0;
    for (const step of path) {
      const next = isMap(node)
        ? node.items.find(({ key }) => (key as { value?: unknown })?.value === step)
        : isSeq(node) && typeof step === 'number'
          ? { key: node.items[step], value: node.items[step] }
          : undefined;
      if (!next) break;
      offset = (next.key as Node | undefined)?.range?.[0] ?? offset;
      node = next.value;
    }
    return lines.linePos(offset).line;
  };

  return {
    id: basename(file, '.yml'),
    file,
    raw: doc.errors.length ? undefined : doc.toJS(),
    errors: doc.errors.map(({ linePos, message }) => ({
      line: linePos?.[0].line ?? 1,
      message: message.split('\n')[0]
    })),
    lineOf
  };
}

export const loadTools = (dir = dataDir) =>
  readdirSync(join(dir, 'tools'))
    .filter((name) => name.endsWith('.yml'))
    .sort()
    .map((name) => readYaml(join(dir, 'tools', name)));

const read = (dir: string, name: string) => readFileSync(join(dir, name), 'utf8');

export const loadFields = (dir = dataDir): Field[] => parse(read(dir, 'fields.yml')).fields;
export const loadChanges = (dir = dataDir): Change[] => parse(read(dir, 'changes.yml')) ?? [];
export const loadStatus = (dir = dataDir): Status =>
  existsSync(join(dir, 'status.json'))
    ? JSON.parse(read(dir, 'status.json'))
    : { checked: '', sources: {} };
