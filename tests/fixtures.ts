import type { File } from '#lib/data/load.ts';
import type { Plan, RawTool, Source } from '#lib/data/types.ts';

export const today = '2026-12-24';

export const source = (given: Partial<Source> = {}): Source => ({
  url: 'https://docs.example.com/privacy',
  title: 'Example Privacy Policy',
  quote: 'we may use your code to train our models',
  read: today,
  archive: 'https://web.archive.org/web/20261224000000/https://docs.example.com/privacy',
  ...given
});

const note = 'Example says so.';

export const plan = (given: Partial<Plan> = {}): Plan => ({
  id: 'pro',
  label: 'Pro',
  type: 'individual',
  price: 'paid',
  trains: { value: 'default-on', note, sources: ['training'] },
  optout: { value: 'you', note, sources: ['training'] },
  retention: { value: '30 days', note, sources: ['training'] },
  zdr: { value: 'no-offer' },
  ...given
});

export const tool = (given: Partial<RawTool> = {}): RawTool => ({
  name: 'Example Code',
  vendor: 'Example',
  kind: 'assistant',
  site: 'https://example.com/',
  domains: ['example.com'],
  plans: [plan()],
  looked: ['https://docs.example.com/privacy'],
  sources: { training: source() },
  ...given
});

export const asFile = (raw: unknown, id = 'example'): File => ({
  id,
  file: `data/tools/${id}.yml`,
  raw,
  errors: [],
  lineOf: () => 1
});
