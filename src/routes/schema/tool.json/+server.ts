import { json } from '@sveltejs/kit';
import { toolSchema } from '#lib/data/schema.ts';
import { data } from '#lib/server/data.ts';
import { absolute } from '#lib/site.ts';

export const prerender = true;

export const GET = () => json({ $id: absolute('/schema/tool.json'), ...toolSchema(data().fields) });
