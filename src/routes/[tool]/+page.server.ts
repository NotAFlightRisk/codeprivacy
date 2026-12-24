import { error } from '@sveltejs/kit';
import { data, lastRead } from '#lib/server/data.ts';

export const entries = () => data().tools.map(({ id }) => ({ tool: id }));

export const load = ({ params }) => {
  const tool = data().tools.find(({ id }) => id === params.tool);
  if (!tool) error(404, 'No such tool');
  return {
    tool,
    fields: data().fields,
    changes: data().changes.filter((change) => change.tool === tool.id),
    modified: lastRead(tool)
  };
};
