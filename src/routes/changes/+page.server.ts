import { data } from '#lib/server/data.ts';

export const load = () => ({
  changes: data().changes,
  names: Object.fromEntries(data().tools.map(({ id, name }) => [id, name]))
});
