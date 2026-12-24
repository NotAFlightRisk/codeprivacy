import {
  kinds,
  planFields,
  planTypes,
  prices,
  routeFields,
  type Field,
  type FieldId
} from '#lib/data/types.ts';

const text = { type: 'string', minLength: 1 };
const slug = '^[a-z0-9]+(-[a-z0-9]+)*$';
const link = { type: 'string', pattern: '^https://[\\w-]+(\\.[\\w-]+)+([/?#]\\S*)?$' };
const date = { type: 'string', pattern: '^\\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])$' };
const archive = {
  type: 'string',
  pattern: '^https://web\\.archive\\.org/web/\\d{14}/https?://'
};
const list = (items: object, limits = {}) => ({
  type: 'array',
  items,
  uniqueItems: true,
  ...limits
});
const map = (required: string[], properties: Record<string, object>) => ({
  type: 'object',
  additionalProperties: false,
  required,
  properties
});

export const period = '^[1-9]\\d* (hour|day|month|year)s?$';

export const maxQuoteWords = 30;

const quote = {
  ...text,
  description: `The vendor's own words, exactly as on the page, ${maxQuoteWords} at most`
};

function cell(field: Field) {
  const named = { enum: Object.keys(field.options) };
  const value = {
    description: field.question,
    ...(field.period ? { anyOf: [named, { type: 'string', pattern: period }] } : named)
  };
  const claim = { value, sources: list(text, { minItems: 1, maxItems: 2 }) };
  return map(['value'], {
    ...claim,
    ...(field.partial && { partial: { const: true, description: field.partial.meaning } }),
    note: { ...text, description: 'Our plain reading of the quote, in a sentence' },
    conflict: map(['value', 'sources'], claim)
  });
}

/** JSON Schema for data/tools/*.yml, for editors and the validator alike */
export function toolSchema(fields: Field[]) {
  const cells = (ids: readonly FieldId[]) =>
    Object.fromEntries(ids.map((id) => [id, cell(fields.find((field) => field.id === id)!)]));

  const plan = map(['id', 'label', 'type', 'price', 'trains', 'retention', 'zdr'], {
    id: { type: 'string', pattern: slug },
    label: { ...text, description: "The plan's name, as the vendor writes it" },
    type: { enum: planTypes },
    price: { enum: prices },
    closed: { const: true, description: 'Still running, but shut to new customers' },
    ...cells(planFields)
  });

  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title: 'A tool on CodePrivacy',
    ...map(['name', 'vendor', 'kind', 'site', 'domains', 'sources'], {
      name: text,
      formerly: { ...text, description: 'The name people might still know it by' },
      vendor: text,
      kind: { enum: kinds },
      site: link,
      domains: {
        ...list({ type: 'string', pattern: '^[a-z0-9-]+(\\.[a-z0-9-]+)+$' }, { minItems: 1 }),
        description: 'The only sites its sources can be on'
      },
      plans: list(plan, { minItems: 1 }),
      route: map([...routeFields], cells(routeFields)),
      gotchas: list(map(['text', 'sources'], { text, sources: list(text, { minItems: 1 }) }), {
        maxItems: 5
      }),
      looked: { ...list(link), description: 'Every page read for this file, quoted or not' },
      sources: {
        type: 'object',
        propertyNames: { pattern: slug },
        additionalProperties: map(['url', 'title', 'quote', 'read'], {
          url: link,
          title: text,
          quote,
          read: { ...date, description: 'The day a person last read it' },
          read_from: { const: 'archive', description: "When the live page wouldn't load" },
          by_hand: {
            const: true,
            description: "When the page needs JavaScript, so the daily check can't read it"
          },
          archive
        })
      }
    })
  };
}

export const changesSchema = list(
  map(['date', 'tool', 'kind', 'title', 'summary', 'url', 'source'], {
    date,
    tool: { type: 'string', pattern: slug },
    kind: { enum: ['policy', 'correction'] },
    title: { ...text, maxLength: 90 },
    summary: text,
    url: link,
    source: text,
    quote,
    before: { ...archive, description: 'A copy from before, when the vendor never announced it' },
    asked_by: { ...text, description: 'Who asked, when a correction came from the vendor' }
  })
);
