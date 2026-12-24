import { dataset } from '#lib/data/build.ts';
import type { Dataset, Tool } from '#lib/data/types.ts';

let cached: Dataset | undefined;
export const data = () => (cached ??= dataset());

export const toolsOf = (kind: Tool['kind']) => data().tools.filter((tool) => tool.kind === kind);

/** The last day a person read anything here, or a policy change went in */
export const updated = () =>
  data()
    .tools.flatMap(({ sources }) => Object.values(sources).map(({ read }) => read))
    .sort()
    .at(-1)!;

export const lastRead = ({ sources }: Tool) =>
  Object.values(sources)
    .map(({ read }) => read)
    .sort()
    .at(-1)!;
