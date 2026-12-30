import { type CSSProperties, type ReactElement, useState } from 'react';
import { describe, expect, onTestFinished, test, vi } from 'vitest';
import { cdp, page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Select } from '../src/index.js';
import { banana, type Fruit, fruits, list, option, search, trigger } from './helpers.js';

const Icon = ({ name, display }: { name: string; display?: CSSProperties['display'] }) => (
  <svg data-testid={name} width="16" height="16" style={{ display }} />
);
const icon = (name: string) => page.getByTestId(name);
const remove = page.getByRole('button', { name: 'Remove Banana' });
const clear = page.getByRole('button', { name: 'Clear' });

const middle = (element: Element) => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x: x + width / 2, y: y + height / 2 };
};
/** Whether the stylesheet draws something there. */
const isDrawn = (element: Element, place: '::before' | '::after') => getComputedStyle(element, place).content !== 'none';
const drawn = () => ({
  arrow: isDrawn(trigger.element().parentElement!, '::after'),
  clear: isDrawn(clear.element(), '::before'),
  remove: isDrawn(remove.element(), '::before'),
  check: isDrawn(option('Banana').element(), '::after'),
  loading: isDrawn(list.element(), '::after'),
  search: isDrawn(search.element().parentElement!, '::before'),
});

test('the stylesheet draws the icons', async () => {
  await render(<Select aria-label="Fruit" options={fruits} isMulti defaultValue={[banana]} isLoading />);

  await trigger.click();

  expect(drawn()).toEqual({ arrow: true, clear: true, remove: true, check: true, loading: true, search: true });
});

test('your icons take their place', async () => {
  await render(
    <Select
      aria-label="Fruit"
      options={fruits}
      isMulti
      defaultValue={[banana]}
      isLoading
      icons={{
        arrow: <Icon name="arrow" />,
        clear: <Icon name="clear" />,
        remove: <Icon name="remove" />,
        check: <Icon name="check" />,
        loading: <Icon name="loading" />,
        search: <Icon name="search" />,
      }}
    />,
  );

  await trigger.click();

  await expect.element(icon('arrow')).toBeVisible();
  await expect.element(clear.getByTestId('clear')).toBeVisible();
  await expect.element(remove.getByTestId('remove')).toBeVisible();
  await expect.element(option('Banana').getByTestId('check')).toBeVisible();
  await expect.element(list.getByTestId('loading')).toBeVisible();
  await expect.element(icon('search')).toBeVisible();
  expect(drawn()).toEqual({ arrow: false, clear: false, remove: false, check: false, loading: false, search: false });
});

test('changing one icon keeps the others', async () => {
  await render(
    <Select aria-label="Fruit" options={fruits} isMulti defaultValue={[banana]} isLoading icons={{ clear: 'x' }} />,
  );

  await trigger.click();

  expect(drawn()).toEqual({ arrow: true, clear: false, remove: true, check: true, loading: true, search: true });
});

test('null leaves an icon out', async () => {
  await render(
    <Select
      aria-label="Fruit"
      options={fruits}
      isMulti
      defaultValue={[banana]}
      isLoading
      icons={{ arrow: null, check: null, loading: null, search: null }}
    />,
  );

  await trigger.click();

  expect(drawn()).toEqual({ arrow: false, clear: true, remove: true, check: false, loading: false, search: false });
});

test('an arrow that is left out leaves no room behind', async () => {
  await render(
    <Select aria-label="Fruit" options={fruits} defaultValue={banana} isClearable icons={{ arrow: null }} />,
  );
  const control = trigger.element().parentElement!;
  const end = control.getBoundingClientRect().right;

  expect(end - middle(clear.element()).x).toBeLessThan(20);
  expect(clear.element().getBoundingClientRect().left).toBeGreaterThan(trigger.element().getBoundingClientRect().right);

  await clear.click();
  await expect.element(clear).not.toBeInTheDocument();
  expect(end - trigger.element().getBoundingClientRect().right).toBeLessThan(10);
});

test('--vselect-arrow-width makes room for a wider arrow, next to the clear button', async () => {
  await render(
    <Select
      aria-label="Fruit"
      options={fruits}
      defaultValue={banana}
      isClearable
      icons={{ arrow: <Icon name="arrow" /> }}
      style={{ '--vselect-arrow-width': '60px' } as CSSProperties}
    />,
  );
  const control = trigger.element().parentElement!;
  const end = control.getBoundingClientRect().right;

  expect(end - middle(icon('arrow').element()).x).toBeCloseTo(31, 0);
  expect(end - clear.element().getBoundingClientRect().right).toBeCloseTo(59, 0);
  expect(clear.element().getBoundingClientRect().left).toBeGreaterThan(trigger.element().getBoundingClientRect().right);
});

const svg = (name: string) => `<svg data-testid="${name}" width="16" height="16"></svg>`;

test.each<{ as: string; make: (name: string) => ReactElement }>([
  { as: 'inline elements', make: (name) => <Icon name={name} display="inline" /> },
  // What Tailwind makes of every svg.
  { as: 'blocks', make: (name) => <Icon name={name} display="block" /> },
  { as: 'the text of an svg', make: (name) => <span dangerouslySetInnerHTML={{ __html: svg(name) }} /> },
])('your icons are in the middle, as $as', async ({ make }) => {
  await render(
    <Select
      aria-label="Fruit"
      options={fruits}
      isMulti
      defaultValue={[banana]}
      icons={{
        arrow: make('arrow'),
        clear: make('clear'),
        remove: make('remove'),
        check: make('check'),
        search: make('search'),
      }}
    />,
  );
  await trigger.click();
  await expect.element(icon('check')).toBeVisible();

  const control = trigger.element().parentElement!;
  const at = (name: string) => middle(icon(name).element());
  expect(at('arrow').y).toBeCloseTo(middle(control).y, 0);
  expect(at('clear')).toEqual({ x: expect.closeTo(middle(clear.element()).x, 0), y: expect.closeTo(middle(control).y, 0) });
  expect(at('remove')).toEqual({
    x: expect.closeTo(middle(remove.element()).x, 0),
    y: expect.closeTo(middle(remove.element()).y, 0),
  });
  expect(at('check').y).toBeCloseTo(middle(option('Banana').element()).y, 0);
  expect(at('search').y).toBeCloseTo(middle(search.element()).y, 0);
});

describe('the magnifier in the search box', () => {
  const box = () => search.element().parentElement!;
  /** Where the text starts, seen from the edge of the box. */
  const start = () => search.element().getBoundingClientRect().left - box().getBoundingClientRect().left;

  test('has the text next to it', async () => {
    await render(<Select aria-label="Fruit" options={fruits} />);
    await trigger.click();

    expect(isDrawn(box(), '::before')).toBe(true);
    expect(start()).toBeCloseTo(12 + 16 + 8, 0);
  });

  test('leaves no room behind with isSearchIconVisible={false}', async () => {
    await render(
      <Select aria-label="Fruit" options={fruits} isSearchIconVisible={false} icons={{ search: <Icon name="search" /> }} />,
    );
    await trigger.click();

    expect(isDrawn(box(), '::before')).toBe(false);
    await expect.element(icon('search')).not.toBeInTheDocument();
    expect(start()).toBeCloseTo(12, 0);
  });
});

test('all of them show in a high contrast mode', async () => {
  const forceColors = async (value: 'active' | 'none') => {
    await cdp().send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value }] });
  };
  onTestFinished(() => forceColors('none'));
  await forceColors('active');
  await render(<Select aria-label="Fruit" options={fruits} isMulti defaultValue={[banana]} isLoading />);
  await trigger.click();
  const canvas = getComputedStyle(list.element().parentElement!).backgroundColor;

  const border = (element: Element) => getComputedStyle(element, '::after').borderBottomColor;
  expect(border(trigger.element().parentElement!)).not.toBe(canvas);
  expect(border(option('Banana').element())).not.toBe(canvas);
  expect(border(list.element())).not.toBe(canvas);
  expect(getComputedStyle(clear.element(), '::before').color).not.toBe(canvas);
  expect(getComputedStyle(search.element().parentElement!, '::before').backgroundColor).not.toBe(canvas);
});

test('the arrow points up while the menu is open', async () => {
  const arrow = () => getComputedStyle(trigger.element().parentElement!, '::after').rotate;
  await render(<Select aria-label="Fruit" options={fruits} />);
  expect(arrow()).toBe('45deg');

  await trigger.click();
  expect(arrow()).toBe('225deg');

  await trigger.click();
  expect(arrow()).toBe('45deg');
});

test('an arrow of yours turns with the menu too', async () => {
  const arrow = () => getComputedStyle(icon('arrow').element().parentElement!).rotate;
  await render(<Select aria-label="Fruit" options={fruits} icons={{ arrow: <Icon name="arrow" /> }} />);
  await expect.element(icon('arrow')).toBeVisible();
  expect(arrow()).toBe('none');

  await trigger.click();

  expect(arrow()).toBe('180deg');
});

test('pressing the arrow is pressing the trigger', async () => {
  await render(<Select aria-label="Fruit" options={fruits} icons={{ arrow: <Icon name="arrow" /> }} />);
  await expect.element(icon('arrow')).toBeVisible();

  const { x, y } = middle(icon('arrow').element());

  expect(document.elementFromPoint(x, y)).toBe(trigger.element());
});

test('your icons get the colors of the theme', async () => {
  const theme = { '--vselect-muted': 'rgb(1, 2, 3)', '--vselect-accent': 'rgb(4, 5, 6)' } as CSSProperties;
  await render(
    <div style={theme}>
      <Select
        aria-label="Fruit"
        options={fruits}
        defaultValue={banana}
        isLoading
        icons={{
          arrow: <Icon name="arrow" />,
          check: <Icon name="check" />,
          loading: <Icon name="loading" />,
          search: <Icon name="search" />,
        }}
      />
    </div>,
  );

  await trigger.click();

  await expect.element(icon('arrow')).toHaveStyle({ color: 'rgb(1, 2, 3)' });
  await expect.element(icon('search')).toHaveStyle({ color: 'rgb(1, 2, 3)' });
  await expect.element(icon('check')).toHaveStyle({ color: 'rgb(4, 5, 6)' });
  await expect.element(icon('loading')).toHaveStyle({ color: 'rgb(4, 5, 6)' });
});

test('screen readers do not read them out', async () => {
  await render(
    <Select aria-label="Fruit" options={fruits} defaultValue={banana} isLoading icons={{ arrow: 'v', check: 'x', loading: 'o' }} />,
  );

  await trigger.click();

  await expect.element(page.getByText('x', { exact: true })).toBeVisible();
  await expect.element(option('Banana')).toBeVisible();
  for (const text of ['v', 'x', 'o']) {
    expect(page.getByText(text, { exact: true }).element().closest('[aria-hidden=true]'), text).not.toBeNull();
  }
});

test('while there is nothing in the list, the loading message is enough', async () => {
  await render(<Select aria-label="Fruit" options={[]} isLoading icons={{ loading: <Icon name="loading" /> }} />);

  await trigger.click();

  await expect.element(page.getByRole('status')).toHaveTextContent('Loading…');
  await expect.element(icon('loading')).not.toBeInTheDocument();
});

test('an icon made outside of the component is rendered only once', async () => {
  const Arrow = vi.fn(() => <svg />);
  const icons = { arrow: <Arrow /> };
  function App() {
    const [fruit, setFruit] = useState<Fruit | null>(null);
    return <Select aria-label="Fruit" options={fruits} value={fruit} onChange={(next) => setFruit(next)} icons={icons} />;
  }
  await render(<App />);

  await trigger.click();
  await option('Cherry').hover();
  await option('Banana').click();

  await expect.element(trigger).toHaveTextContent('Banana');
  expect(Arrow).toHaveBeenCalledOnce();
});
