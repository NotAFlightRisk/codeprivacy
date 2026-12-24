import { data, lastRead, updated } from '#lib/server/data.ts';
import { absolute } from '#lib/site.ts';

export const prerender = true;

// lastmod only where there's a real date to give
export const GET = () => {
  const { changes, tools } = data();
  const pages = [
    { path: '/', modified: updated() },
    { path: '/changes', modified: changes[0]?.date },
    { path: '/methodology' },
    { path: '/corrections' },
    { path: '/contributing' },
    ...tools.map((tool) => ({ path: `/${tool.id}`, modified: lastRead(tool) }))
  ];
  const urls = pages.map(({ path, modified }) => {
    const lastmod = modified ? `<lastmod>${modified}</lastmod>` : '';
    return `<url><loc>${absolute(path)}</loc>${lastmod}</url>`;
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`,
    { headers: { 'Content-Type': 'application/xml' } }
  );
};
