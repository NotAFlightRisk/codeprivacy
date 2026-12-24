import { data, toolsOf, updated } from '#lib/server/data.ts';

export const load = () => ({
  fields: data().fields,
  assistants: toolsOf('assistant'),
  clients: toolsOf('client'),
  updated: updated()
});
