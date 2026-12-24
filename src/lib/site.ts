export const site = {
  name: 'CodePrivacy',
  url: 'https://codeprivacy.peng.ly',
  repo: 'https://github.com/NotAFlightRisk/codeprivacy',
  email: 'hey@peng.ly',
  licence: 'https://creativecommons.org/licenses/by/4.0/',
  description:
    'What AI coding tools say about training on your code, how long they keep it and who can opt out, plan by plan, with a quote for every answer.'
};

// both keep track of what the AI providers do with what a client sends them
export const providerTrackers = [
  { name: 'Developers Digest', url: 'https://www.developersdigest.tech/models/data-retention' },
  { name: 'AI Provider Trust', url: 'https://aiprovidertrust.com/' }
];

// every page lives at its path with no trailing slash, and the home page at /
export const absolute = (path: string) => new URL(path, site.url).href;

// ids for the structured data nodes every page shares
export const schemaIds = { website: absolute('/#website'), publisher: absolute('/#publisher') };

// each page's social image is drawn at build time, at /og/<page>.png
export const ogSize = { width: 1200, height: 630 };
export const ogPage = (path: string) => path.slice(1) || 'index';

export const editUrl = (id: string) => `${site.repo}/edit/main/data/tools/${id}.yml`;

export const correctionUrl = (tool?: string) => {
  const title = tool && `&title=${encodeURIComponent(`[Correction]: ${tool}`)}`;
  return `${site.repo}/issues/new?template=correction.yml${title ?? ''}`;
};
