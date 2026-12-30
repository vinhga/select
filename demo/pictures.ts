/** Takes the pictures in the README from the examples in the demo. */
import { chromium } from 'playwright';
import { createServer } from 'vite';

/** A text next to a part, at a place that is seen from the top left corner of the example. */
type Label = [text: string, part: string, x: number, y: number];

interface Look {
  /** On top of the styles of the demo. */
  css?: string;
  /** The width of the window. */
  width?: number;
  closed?: true;
  /** What to do once the menu is open. */
  keys?: string[];
  hover?: string;
  labels?: Label[];
}

const MARGIN = 16;

const server = await createServer({ root: 'demo' });
await server.listen();
const url = server.resolvedUrls!.local[0]!;
const browser = await chromium.launch({ channel: 'chrome', ignoreDefaultArgs: ['--hide-scrollbars'] });

/** Runs in the page. The labels go into a popover, since only that can lie above the menu. */
function draw(labels: Label[]) {
  const example = document.querySelector('.shown')!;
  const corner = example.getBoundingClientRect();
  const layer = document.body.appendChild(document.createElement('div'));
  layer.id = 'labels';
  layer.popover = 'manual';
  for (const [text, part, left, top] of labels) {
    const { left: from, right: to, top: above, bottom: below } = example.querySelector(part)!.getBoundingClientRect();
    const [x, y] = [corner.left + left, corner.top + top];
    // The point of the part that is the closest to the text.
    const [partX, partY] = [Math.max(from, Math.min(x, to)), Math.max(above, Math.min(y, below))];
    const anchor = x < from ? 'end' : x > to ? 'start' : 'middle';
    const shift = { end: -6, start: 6, middle: 0 }[anchor];
    const dy = anchor === 'middle' ? -6 : 4;
    layer.innerHTML += `<svg>
      <path d="M${x} ${y}L${partX} ${partY}" /><circle cx="${partX}" cy="${partY}" r="2.5" />
      <text x="${x + shift}" y="${y + dy}" text-anchor="${anchor}">${text}</text>
    </svg>`;
  }
  layer.showPopover();
}

async function take(file: string, name: string, look: Look = {}) {
  const { css = '', width: windowWidth = 1000, closed, keys = [], hover, labels = [] } = look;
  const page = await browser.newPage({ viewport: { width: windowWidth, height: 700 }, deviceScaleFactor: 2 });
  await page.goto(url);
  const select = page.getByRole('combobox', { name, exact: true }).first();
  await select.evaluate((element) => element.closest('section')!.classList.add('shown'));
  await page.addStyleTag({
    content: `
      header, h2, p, section:not(.shown) { display: none !important }
      main { padding: 100px calc(50% - 160px) }
      #labels { inset: 0; width: 100%; height: 100%; border: 0; background: none }
      #labels svg { position: absolute; inset: 0; width: 100%; height: 100%; stroke: #db2777; fill: #db2777 }
      #labels text { stroke: none; font: 12px Menlo, monospace }
      ${css}`,
  });
  if (!closed) await select.click();
  for (const key of keys) await page.keyboard.press(key);
  if (hover) await page.locator(hover).first().hover();
  await page.evaluate(draw, labels);

  const boxes = await page
    .locator('section:visible, [popover]:not(#labels), #labels text')
    .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().toJSON() as DOMRect));
  const x = Math.min(...boxes.map((box) => box.left)) - MARGIN;
  const y = Math.min(...boxes.map((box) => box.top)) - MARGIN;
  const width = Math.max(...boxes.map((box) => box.right)) + MARGIN - x;
  const height = Math.max(...boxes.map((box) => box.bottom)) + MARGIN - y;
  await page.screenshot({ path: `images/${file}.png`, clip: { x, y, width, height } });
  console.log(file, Math.round(width), Math.round(height));
  await page.close();
}

async function takeMacos() {
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 }, deviceScaleFactor: 2 });
  await page.goto(`${url}macos.html`);
  await page.getByRole('option').first().waitFor();
  await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)));
  await page.screenshot({ path: 'images/macos.jpg', quality: 80 });
}

const PIN = `url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='gray' stroke-width='1.5'><path d='M8 15S3 9.5 3 6a5 5 0 0 1 10 0c0 3.5-5 9-5 9z'/><circle cx='8' cy='6' r='1.7'/></svg>")`;
/** Pictures that stand next to a closed select need no long menu. */
const LOW = '.vselect-menu { max-height: 190px !important }';

await Promise.all([
  takeMacos(),
  take('default', 'Cities'),
  take('variables', 'Cities', { css: ':root { --vselect-accent: rebeccapurple; --vselect-radius: 10px }' }),
  take('parts', 'Cities by region', {
    hover: 'section:visible .vselect-option',
    labels: [
      ['vselect', '.vselect', -40, 8],
      ['vselect-tag', '.vselect-tag', 20, -20],
      ['vselect-remove', '.vselect-tag + .vselect-tag > .vselect-remove', 178, -20],
      ['vselect-trigger', '.vselect-trigger', 232, -44],
      ['vselect-clear', '.vselect-clear', 286, -20],
      ['vselect-search', '.vselect-search', -40, 70],
      ['vselect-heading', '.vselect-heading', -40, 112],
      ['vselect-option', '.vselect-option', -40, 142],
      ['vselect-menu', '.vselect-menu', 360, 70],
      ['vselect-list', '.vselect-list', 360, 112],
      ['vselect-group', '.vselect-group', 360, 160],
    ],
  }),
  take('states', 'Three at most', {
    keys: ['Enter', 'ArrowDown', 'Enter', 'ArrowDown', 'Enter'],
    hover: 'section:visible .vselect-option:nth-child(2)',
    labels: [
      ['disabled', '.vselect:has(> :disabled)', 360, 19],
      ['invalid', ".vselect:has(> [aria-invalid='true'])", 360, 66],
      ['nothing selected yet', '.vselect-trigger[data-placeholder]', -40, 66],
      ['open', '.vselect[data-open]', 360, 124],
      ['selected', ".vselect-option[aria-selected='true']", 360, 228],
      ['under the mouse', '.vselect-option[data-active]', -40, 262],
      ['cannot be picked', ".vselect-option[aria-disabled='true']", 360, 331],
    ],
  }),
  take('scrollbar', 'City', { css: '.vselect-list::-webkit-scrollbar-thumb { background-color: rebeccapurple }' }),
  take('wide', 'Cities by region', {
    css: `
      .vselect { width: 160px }
      .vselect-menu { width: max-content; min-width: var(--vselect-width) }
      .vselect-heading { position: sticky; top: -6px; z-index: 1; background: Canvas }`,
    keys: ['End'],
  }),
  take('icons', 'City with icons'),
  take('options', 'Assignee'),
  take('texts-empty', 'Tags'),
  take('texts-create', 'Tags', { keys: [...'urgent'] }),
  take('hook', 'Filter by city', { keys: ['Enter', 'ArrowDown', 'Enter'] }),
  take('footer', 'Cities to visit'),
  take('ring', 'City', { css: `${LOW} .vselect[data-open] { outline: 4px solid rgb(59 130 246 / 0.4) }` }),
  take('icon', 'City', {
    closed: true,
    css: `.vselect { padding-inline-start: 34px; background: ${PIN} 10px / 16px no-repeat Canvas }`,
  }),
  take('tags', 'Cities', {
    closed: true,
    css: '.vselect-tag { border-radius: 99px; background: #dbeafe; color: #1e40af }',
  }),
  take('count', 'Cities to count', { closed: true }),
  take('edges', 'City', {
    css: `
      .vselect-list { padding: 0; scrollbar-width: none }
      .vselect-option { padding: 9px 28px 9px 12px; border-radius: 0 }
      .vselect-option[aria-selected='true'] { background: #dbeafe }`,
    keys: ['ArrowDown', 'Enter', 'Enter', 'l', 'ArrowDown'],
  }),
  take('check', 'Cities to count', {
    css: `${LOW} .vselect-option { padding-inline: 28px 6px } .vselect-option::after { inset-inline: 11px auto }`,
  }),
  take('end', 'City', {
    css: `${LOW} .vselect { width: 150px; margin-left: auto } .vselect-menu { --vselect-align: end; width: 260px }`,
  }),
  take('sheet', 'City', {
    width: 352,
    css: `.vselect-menu {
        --vselect-gap: 0px; position: fixed !important; inset: auto 0 0 !important; width: auto;
        max-height: 60dvh !important; border-radius: 16px 16px 0 0;
      }
      .vselect-menu::backdrop { background: rgb(0 0 0 / 0.4) }
      .vselect-search { display: none }`,
  }),
  take('label', 'Destination', { closed: true }),
  take('label-up', 'Destination', { css: LOW }),
]);

await browser.close();
await server.close();
