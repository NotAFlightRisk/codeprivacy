import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import satori from 'satori';
import type { Tone, Tool } from '#lib/data/types.ts';
import { data, toolsOf } from '#lib/server/data.ts';
import { ogSize, site } from '#lib/site.ts';
import { answerFor, byId, planColumns, routeColumns, rowsOf } from '#lib/view.ts';

// Social images drawn at build time: satori lays the divs out as SVG, resvg makes the PNG

// the light theme from app.css
const ink = '#0f1214';
const muted = '#565c62';
const faint = '#d2d7db';
const tones: Record<Tone, { background: string; color: string }> = {
  trains: { background: '#ab3a31', color: '#ffffff' },
  clear: { background: '#4d647c', color: '#ffffff' },
  choice: { background: '#c3d2e1', color: ink },
  unknown: { background: '#e4e7e9', color: ink }
};

type Child = Node | string | false | undefined;
interface Node {
  type: string;
  props: Record<string, unknown>;
}

const div = (style: object, ...children: Child[]): Node => ({
  type: 'div',
  props: { style: { display: 'flex', ...style }, children: children.filter(Boolean) }
});

const svg = (source: string, size: number): Node => ({
  type: 'img',
  props: {
    src: `data:image/svg+xml;base64,${Buffer.from(source).toString('base64')}`,
    width: size,
    height: size
  }
});
const favicon = () => readFileSync(resolve('static/favicon.svg'), 'utf8');
const icon = (id: string, size: number) =>
  svg(
    readFileSync(resolve(`static/icons/${id}.svg`), 'utf8').replaceAll('currentColor', ink),
    size
  );

const frame = (...content: Child[]) =>
  div(
    {
      width: '100%',
      height: '100%',
      boxSizing: 'border-box',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '48px 64px 56px',
      background: '#ffffff',
      color: ink,
      fontFamily: 'Hanken Grotesk'
    },
    div(
      { alignItems: 'center', gap: 16, fontSize: 32, fontWeight: 700, letterSpacing: '-0.03em' },
      svg(favicon(), 44),
      site.name
    ),
    ...content
  );

const headline = (text: string, size = 92) =>
  div(
    { maxWidth: 1000, fontSize: size, fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1 },
    text
  );

const trainingTones = (tools: Tool[]) => {
  const { trains } = byId(data().fields);
  return tools.flatMap(({ plans }) =>
    plans.map((plan) => trains.options[plan.trains.value].tone ?? 'unknown')
  );
};

/** The table's first column, every plan a block, in the order the site lists them */
const everyPlan = () =>
  div(
    { gap: 4, height: 150 },
    ...trainingTones(toolsOf('assistant')).map((tone) =>
      div({ flex: 1, background: tones[tone].background })
    )
  );

function toolImage(tool: Tool) {
  const fields = byId(data().fields);
  const [column] = tool.route ? routeColumns : planColumns;
  // five fit, so a longer list keeps its last line for how many are left
  const rows = rowsOf(tool);
  const shown = rows.length > 5 ? rows.slice(0, 4) : rows;
  const more = rows.length - shown.length;
  return frame(
    div(
      { alignItems: 'center', gap: 28 },
      icon(tool.id, 88),
      headline(tool.name, Math.min(92, Math.floor(1500 / tool.name.length)))
    ),
    div(
      { flexDirection: 'column', borderTop: `6px solid ${ink}`, fontSize: 30 },
      ...shown.map(({ plan, cells }) => {
        const answer = answerFor(column, cells, fields)!;
        const tone = tones[answer.tone ?? 'unknown'];
        return div(
          { alignItems: 'center', height: 56, borderBottom: `2px solid ${faint}` },
          div({ width: 560 }, plan?.label ?? column.label),
          div(
            {
              flex: 1,
              height: 56,
              alignItems: 'center',
              gap: 16,
              padding: '0 24px',
              fontWeight: 700,
              ...tone
            },
            answer.label,
            answer.extra && div({ fontSize: 24, fontWeight: 400 }, answer.extra)
          )
        );
      }),
      more > 0 &&
        div(
          { alignItems: 'center', height: 56, color: muted },
          `and ${more} more plan${more > 1 ? 's' : ''}`
        )
    )
  );
}

export const pages: Record<string, string> = {
  index: 'Does your AI coding tool train on your code?',
  changes: 'When AI coding tools changed their code policies',
  methodology: 'How we read AI coding tool policies',
  corrections: 'Something wrong? Tell us',
  contributing: 'How to contribute'
};

let fonts: { name: string; data: Buffer; weight: 400 | 700; style: 'normal' }[] | undefined;
let wasm: Promise<void> | undefined;

async function render(node: Node) {
  fonts ??= ([400, 700] as const).map((weight) => ({
    name: 'Hanken Grotesk',
    data: readFileSync(
      resolve(
        `node_modules/@fontsource/hanken-grotesk/files/hanken-grotesk-latin-${weight}-normal.woff2`
      )
    ),
    weight,
    style: 'normal'
  }));
  return rasterise(await satori(node as never, { ...ogSize, fonts }));
}

async function rasterise(source: string, width?: number) {
  wasm ??= initWasm(readFileSync(resolve('node_modules/@resvg/resvg-wasm/index_bg.wasm')));
  await wasm;
  const fitTo = width ? { mode: 'width' as const, value: width } : undefined;
  return Buffer.from(new Resvg(source, { fitTo }).render().asPng());
}

/** The PNG for a page, or for a tool's id */
export async function drawPage(page: string) {
  if (Object.hasOwn(pages, page)) return render(frame(headline(pages[page]), everyPlan()));
  const tool = data().tools.find(({ id }) => id === page);
  if (tool) return render(toolImage(tool));
}

/** The favicon at a size search engines will take as a logo */
export const drawLogo = () => rasterise(favicon(), 512);
