import { data } from '#lib/server/data.ts';

export const load = () => ({ fields: data().fields });
