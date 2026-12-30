import type { CSSProperties, ReactNode } from 'react';
import { afterEach, expect, onTestFinished, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Select } from '../src/index.js';
import { fruits, list, option, search, trigger } from './helpers.js';

const GAP = 4;
const numbers = Array.from({ length: 100 }, (_, index) => ({ value: index, label: `No. ${index}` }));

const control = () => trigger.element().parentElement!.getBoundingClientRect();
const menu = () => list.element().parentElement!.getBoundingClientRect();

const Box = ({ children, ...style }: CSSProperties & { children?: ReactNode }) => <div style={style}>{children}</div>;

const openMenu = async () => {
  await trigger.click();
  await expect.element(list).toBeInTheDocument();
};

afterEach(() => page.viewport(414, 896));

test('sits right under the control and is as wide', async () => {
  await render(
    <Box margin="50px 70px" width={200}>
      <Select aria-label="Fruit" options={fruits} />
    </Box>,
  );

  await openMenu();

  expect(menu().top).toBeCloseTo(control().bottom + GAP, 0);
  expect(menu().left).toBeCloseTo(control().left, 0);
  expect(menu().width).toBeCloseTo(control().width, 0);
});

test('stands above the control when there is only room there', async () => {
  await page.viewport(414, 500);
  await render(
    <Box marginTop={400}>
      <Select aria-label="Fruit" options={fruits} />
    </Box>,
  );

  await openMenu();

  expect(menu().bottom).toBeCloseTo(control().top - GAP, 0);
});

test('--vselect-gap says how far it is from the control, on either side', async () => {
  await page.viewport(414, 500);
  const gap = { '--vselect-gap': '1em', fontSize: 20 } as CSSProperties;
  const screen = await render(
    <Box {...gap}>
      <Select aria-label="Fruit" options={fruits} />
    </Box>,
  );
  await openMenu();
  expect(menu().top).toBeCloseTo(control().bottom + 20, 0);

  await screen.rerender(
    <Box {...gap} marginTop={400}>
      <Select aria-label="Fruit" options={fruits} />
    </Box>,
  );

  await expect.poll(() => control().top - menu().bottom).toBeCloseTo(20, 0);
});

test('stays on its side and next to the control while a search shrinks it', async () => {
  await page.viewport(414, 500);
  await render(
    <Box marginTop={380}>
      <Select aria-label="Fruit" options={fruits} />
    </Box>,
  );
  await openMenu();
  const height = menu().height;

  await userEvent.keyboard('ban');

  await expect.poll(() => menu().height).toBeLessThan(height - 50);
  expect(menu().bottom).toBeCloseTo(control().top - GAP, 0);
});

test('changes sides when it grows out of the room it has', async () => {
  await page.viewport(414, 500);
  const Loading = ({ options }: { options: typeof numbers }) => (
    <Box marginTop={330}>
      <Select aria-label="Fruit" options={options} />
    </Box>
  );
  const screen = await render(<Loading options={[]} />);
  await openMenu();
  expect(menu().top).toBeGreaterThan(control().bottom);

  await screen.rerender(<Loading options={numbers} />);

  await expect.poll(() => menu().bottom).toBeCloseTo(control().top - GAP, 0);
});

test('follows the control when something else on the page moves it', async () => {
  await render(
    <>
      <div data-testid="above" />
      <Select aria-label="Fruit" options={fruits} />
    </>,
  );
  await openMenu();

  (page.getByTestId('above').element() as HTMLElement).style.height = '100px';

  await expect.poll(() => menu().top - control().bottom).toBeCloseTo(GAP, 0);
});

test('changes nothing on the page while nothing moves', async () => {
  await render(<Select aria-label="Fruit" options={fruits} />);
  await openMenu();
  await expect.element(search).toHaveFocus();
  const onChange = vi.fn();
  const observer = new MutationObserver(onChange);
  onTestFinished(() => observer.disconnect());

  observer.observe(document.body, { attributes: true, childList: true, subtree: true });
  await new Promise((resolve) => setTimeout(resolve, 100));

  expect(onChange).not.toHaveBeenCalled();
});

test('is 300px tall at most, or as tall as maxMenuHeight says', async () => {
  const screen = await render(<Select aria-label="Fruit" options={numbers} />);
  await openMenu();
  expect(menu().height).toBeCloseTo(300, 0);

  await screen.rerender(<Select aria-label="Fruit" options={numbers} maxMenuHeight={200} />);

  expect(menu().height).toBeCloseTo(200, 0);
  await expect.element(search).toBeInViewport({ ratio: 1 });
});

test('fits in the room it has', async () => {
  await page.viewport(414, 300);
  await render(
    <Box marginTop={30}>
      <Select aria-label="Fruit" options={numbers} />
    </Box>,
  );

  await openMenu();

  expect(menu().bottom).toBeLessThanOrEqual(300);
  expect(menu().height).toBeGreaterThan(150);
});

test.each([0.8, 1.5])('keeps its place when CSS zooms the page to %s', async (zoom) => {
  await page.viewport(414, 500);
  const Zoomed = ({ marginTop }: { marginTop: number }) => (
    <Box zoom={zoom} margin={`${marginTop}px 30px 0`} width={200}>
      <Select aria-label="Fruit" options={numbers} />
    </Box>
  );
  const screen = await render(<Zoomed marginTop={20} />);

  await openMenu();
  expect(menu().top).toBeCloseTo(control().bottom + GAP * zoom, 0);
  expect(menu().left).toBeCloseTo(control().left, 0);
  expect(menu().width).toBeCloseTo(control().width, 0);
  expect(menu().bottom).toBeLessThanOrEqual(500);

  await screen.rerender(<Zoomed marginTop={420 / zoom} />);
  await expect.poll(() => control().top - menu().bottom).toBeCloseTo(GAP * zoom, 0);
  expect(menu().top).toBeGreaterThanOrEqual(0);
});

test.each([
  { place: 'in the middle', marginTop: 300 },
  { place: 'behind the keyboard', marginTop: 600 },
])('stays above the keyboard of an iPhone, with the control $place', async ({ marginTop }) => {
  await page.viewport(414, 800);
  await render(
    <Box margin={`${marginTop}px 0 1000px`}>
      <Select aria-label="Fruit" options={numbers} />
    </Box>,
  );
  // As measured there: the page scrolls to the search box, and offsetTop is that distance once more.
  window.scrollTo(0, 90);
  const view = window.visualViewport!;
  vi.spyOn(view, 'offsetTop', 'get').mockReturnValue(90);
  vi.spyOn(view, 'height', 'get').mockReturnValue(400);
  onTestFinished(() => void vi.restoreAllMocks());

  trigger.element().dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await expect.element(list).toBeInTheDocument();

  expect(menu().top).toBeGreaterThanOrEqual(0);
  expect(menu().bottom).toBeLessThanOrEqual(400);
  expect(menu().height).toBeGreaterThan(150);
});

test('is not cut off by the containers around it', async () => {
  await render(
    <>
      <Box height={50} overflow="hidden" position="relative" zIndex={0} transform="translateX(20px)">
        <Select aria-label="Fruit" options={fruits} />
      </Box>
      <Box height={300} position="relative" zIndex={1000} background="white" />
    </>,
  );

  await openMenu();
  await option('Banana').click();

  await expect.element(trigger).toHaveTextContent('Banana');
});

test('follows the control when something around it scrolls', async () => {
  await render(
    <Box height={200} overflow="auto">
      <Box height={600} paddingTop={100}>
        <Select aria-label="Fruit" options={fruits} />
      </Box>
    </Box>,
  );
  await openMenu();
  const before = menu().top;

  trigger.element().closest('[style*="overflow"]')!.scrollTop = 60;

  await expect.poll(() => menu().top).toBeCloseTo(before - 60, 0);
  expect(menu().top).toBeCloseTo(control().bottom + GAP, 0);
});

test('stays inside the window when it is wider than the control', async () => {
  const style = document.head.appendChild(document.createElement('style'));
  style.textContent = '.vselect-menu { width: 300px }';
  await render(
    <Box marginLeft={300} width={100}>
      <Select aria-label="Fruit" options={fruits} />
    </Box>,
  );

  await openMenu();

  expect(menu().width).toBe(300);
  expect(menu().right).toBeLessThanOrEqual(innerWidth);
  style.remove();
});

test.each([
  { dir: 'ltr', align: 'start', edge: 'left' },
  { dir: 'ltr', align: 'end', edge: 'right' },
  { dir: 'rtl', align: 'start', edge: 'right' },
  { dir: 'rtl', align: 'end', edge: 'left' },
] as const)('--vselect-align: $align in $dir keeps a wider menu to the $edge of the control', async ({ dir, align, edge }) => {
  const style = document.head.appendChild(document.createElement('style'));
  style.textContent = `:root { --vselect-align: ${align} } .vselect-menu { width: 200px }`;
  onTestFinished(() => style.remove());
  await render(
    <div dir={dir}>
      <Box margin="0 150px" width={100}>
        <Select aria-label="Fruit" options={fruits} />
      </Box>
    </div>,
  );

  await openMenu();

  expect(menu().width).toBe(200);
  expect(menu()[edge]).toBeCloseTo(control()[edge], 0);
});

test('still opens under the control in a browser without popovers', async () => {
  const { showPopover } = HTMLElement.prototype;
  Reflect.deleteProperty(HTMLElement.prototype, 'showPopover');
  vi.spyOn(HTMLElement.prototype, 'popover', 'set').mockImplementation(() => {});
  const setAttribute = vi.spyOn(HTMLElement.prototype, 'setAttribute').mockImplementation(function (this: Element, name, value) {
    if (name !== 'popover') Element.prototype.setAttribute.call(this, name, value);
  });
  await render(
    <>
      <Select aria-label="Fruit" options={numbers} />
      <Box marginTop={85}>
        <Select aria-label="Right under No. 1" options={fruits} />
      </Box>
    </>,
  );

  await openMenu();
  expect(menu().top).toBeCloseTo(control().bottom, -1);
  expect(menu().width).toBeCloseTo(control().width, -1);
  expect(menu().height).toBeCloseTo(300, 0);
  const second = option('No. 1').element();
  const { left, top } = second.getBoundingClientRect();
  expect(document.elementFromPoint(left + 20, top + 20)).toBe(second);
  await option('No. 1').click();

  await expect.element(trigger).toHaveTextContent('No. 1');
  HTMLElement.prototype.showPopover = showPopover;
  setAttribute.mockRestore();
  vi.restoreAllMocks();
});
