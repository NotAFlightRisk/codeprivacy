import { json } from '@sveltejs/kit';
import { data } from '#lib/server/data.ts';
import { absolute, site } from '#lib/site.ts';

export const prerender = true;

export const GET = () => {
  const { built, fields, tools, changes } = data();
  return json({
    site: absolute('/'),
    built,
    licence: {
      data: `CC BY 4.0, ${site.licence} - credit CodePrivacy with a link to ${absolute('/')}`,
      quotes:
        "Everything under a quotes key is the vendor's own words. It's theirs, and it isn't covered by the licence."
    },
    fields,
    // the vendors' words sit apart from ours, since they're licensed differently
    tools: tools.map(({ sources, ...tool }) => ({
      ...tool,
      page: absolute(`/${tool.id}`),
      sources: Object.fromEntries(
        Object.entries(sources).map(([id, { quote: _, ...source }]) => [id, source])
      ),
      quotes: Object.fromEntries(Object.entries(sources).map(([id, { quote }]) => [id, quote]))
    })),
    changes: changes.map(({ quote: _, ...change }) => change)
  });
};
