import type { CSSProperties } from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Select } from '../src/index.js';
import { apple, banana, type Fruit, fruits, list, option, optionNames, search, trigger } from './helpers.js';

const numbers = Array.from({ length: 50 }, (_, index) => ({ value: index, label: `No. ${index}` }));

const css = (text: string) => {
  const style = document.head.appendChild(document.createElement('style'));
  style.className = 'test-style';
  style.textContent = text;
};
afterEach(() => document.querySelectorAll('.test-style').forEach((style) => style.remove()));

const status = page.getByRole('status');

test('adds your classes to each part', async () => {
  const names = ['trigger', 'tag', 'remove', 'clear', 'menu', 'search', 'list', 'group', 'heading', 'option', 'status'] as const;
  await render(
    <Select
      aria-label="Fruit"
      options={[{ label: 'All', options: fruits }]}
      isMulti
      defaultValue={[apple]}
      className="my-select"
      classNames={Object.fromEntries(names.map((name) => [name, `my-${name}`]))}
    />,
  );
  await trigger.click();

  expect(trigger.element().parentElement).toHaveClass('vselect', 'my-select');
  for (const name of names) expect(document.querySelector(`.my-${name}`), name).not.toBeNull();
  await expect.element(option('Apple')).toHaveClass('vselect-option', 'my-option');
});

test('style is for the control, like className', async () => {
  await render(<Select aria-label="Fruit" options={fruits} style={{ width: 123 }} />);

  expect(trigger.element().parentElement).toHaveStyle({ width: '123px' });
});

test('one class of yours is enough to restyle a part', async () => {
  css('.roomy { padding: 20px }');
  await render(
    <Select aria-label="Fruit" options={fruits} classNames={{ list: 'roomy', option: 'roomy', status: 'roomy' }} />,
  );
  await trigger.click();
  await expect.element(option('Apple')).toHaveStyle({ padding: '20px' });
  await expect.element(list).toHaveStyle({ padding: '20px' });

  await userEvent.keyboard('xyz');
  await expect.element(status).toHaveStyle({ padding: '20px' });
});

test('one class of yours is also enough where the select has tags, icons and a loading menu', async () => {
  css(`.mine { display: grid; padding: 3px; min-width: 50px }
    .mine::after { content: none }`);
  const classNames = { trigger: 'mine', option: 'mine', list: 'mine' };
  await render(
    <Select
      aria-label="Fruit"
      options={fruits}
      isMulti
      defaultValue={[apple]}
      isLoading
      className="mine"
      classNames={classNames}
    />,
  );

  await trigger.click();

  const parts = [trigger.element().parentElement!, trigger.element(), list.element(), option('Apple').element()];
  for (const part of parts) {
    const { display, padding, minWidth } = getComputedStyle(part);
    expect([part.className, display, padding, minWidth]).toEqual([part.className, 'grid', '3px', '50px']);
    expect(getComputedStyle(part, '::after').content, part.className).toBe('none');
  }
});

test('data-open on the control says that the menu is open', async () => {
  await render(<Select aria-label="Fruit" options={fruits} />);
  const control = trigger.element().parentElement!;
  expect(control).not.toHaveAttribute('data-open');

  await trigger.click();
  expect(control).toHaveAttribute('data-open');

  await userEvent.keyboard('{Escape}');
  await expect.element(control).not.toHaveAttribute('data-open');
});

test('what you lay over the control stays there while the menu is open', async () => {
  await render(
    <div style={{ position: 'relative' }}>
      <Select aria-label="Fruit" options={fruits} />
      <span style={{ position: 'absolute', top: 5, left: 5 }}>New</span>
    </div>,
  );
  await trigger.click();
  await expect.element(list).toBeVisible();

  const badge = page.getByText('New').element();
  const { x, y } = badge.getBoundingClientRect();
  expect(document.elementFromPoint(x + 5, y + 5)).toBe(badge);
});

test('the scrollbar appears over the list and widens only over the thumb', async () => {
  css('.theme { --vselect-background: white; --vselect-border: #aaa; --vselect-muted: #464646 }');
  await render(<Select aria-label="Fruit" className="theme" options={numbers} />);
  await trigger.click();
  const { width, height } = list.element().getBoundingClientRect();
  const row = option('No. 1').element();
  const rowWidth = row.getBoundingClientRect().width;
  // Chrome reports the thumb's hover style in getComputedStyle even over an option.
  // Read one horizontal line through the painted thumb, using the gray levels above.
  const pixels = async () => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + (await list.screenshot({ save: false, scale: 'css' }));
    await image.decode();
    const ctx = document.createElement('canvas').getContext('2d')!;
    ctx.drawImage(image, image.width - 6, 20, 6, 1, 0, 0, 6, 1);
    return [...ctx.getImageData(0, 0, 6, 1).data].filter((_, i) => i % 4 === 0);
  };
  const hidden = [255, 255, 255, 255, 255, 255];
  const slim = [255, 170, 170, 170, 170, 255];
  expect(await pixels()).toEqual(hidden);

  await option('No. 1').hover();
  expect(await pixels()).toEqual(slim);
  await list.hover({ position: { x: width - 3, y: height - 20 } });
  expect(await pixels()).toEqual(slim);
  await list.hover({ position: { x: width - 3, y: 20 } });
  expect(await pixels()).toEqual([160, 160, 160, 160, 160, 160]);
  expect(row.getBoundingClientRect().width).toBe(rowWidth);
  await option('No. 1').hover();
  expect(await pixels()).toEqual(slim);

  await search.hover();
  expect(await pixels()).toEqual(hidden);
});

test('the scrollbar takes no room from the options', async () => {
  const room = (name: string) => {
    const [outer, inner] = [list, option(name)].map((part) => part.element().getBoundingClientRect()) as [DOMRect, DOMRect];
    return { left: inner.left - outer.left, right: outer.right - inner.right };
  };
  await render(<Select aria-label="Fruit" options={numbers} />);
  await trigger.click();
  expect(room('No. 1')).toEqual({ left: 6, right: 6 });

  await search.fill('No. 49');

  await expect.poll(optionNames).toEqual(['No. 49']);
  expect(room('No. 49')).toEqual({ left: 6, right: 6 });
});

test('one class of yours makes the options reach from edge to edge', async () => {
  css('.flush { padding: 0; scrollbar-width: none }');
  await render(<Select aria-label="Fruit" options={fruits} classNames={{ list: 'flush' }} />);

  await trigger.click();

  const { left, width } = list.element().getBoundingClientRect();
  expect(option('Apple').element().getBoundingClientRect()).toMatchObject({ left, width });
});

test('a theme set around the select reaches its menu', async () => {
  css('.theme { --vselect-background: rgb(1, 2, 3); --vselect-radius: 11px }');
  await render(
    <div className="theme">
      <Select aria-label="Fruit" options={fruits} />
    </div>,
  );

  await trigger.click();

  const menu = list.element().parentElement!;
  expect(getComputedStyle(menu).backgroundColor).toBe('rgb(1, 2, 3)');
  expect(getComputedStyle(menu).borderRadius).toBe('11px');
});

test('the styles of an app for all its buttons and inputs stay out', async () => {
  css(`button, input, [type=text] { height: 80px; border-radius: 9px; box-shadow: 0 0 9px red; text-transform: uppercase }
    button:focus { outline: 9px solid red }`);
  await render(<Select aria-label="Fruit" options={fruits} isMulti defaultValue={[apple]} />);
  await trigger.click();

  trigger.element().focus();

  expect(trigger.element().parentElement!.offsetHeight).toBe(38);
  for (const element of document.querySelectorAll('.vselect button, .vselect input')) {
    const { borderRadius, boxShadow, textTransform, outlineStyle } = getComputedStyle(element);
    expect([borderRadius, boxShadow, textTransform, outlineStyle]).toEqual(['0px', 'none', 'none', 'none']);
  }
});

test('a long value does not make its place any wider', async () => {
  const long = { value: 'long', label: 'The longest name that anybody ever gave to a piece of fruit' };
  const box = (element: Element) => Math.round(element.getBoundingClientRect().width);
  const Pair = ({ style }: { style: CSSProperties }) => (
    <div data-testid="pair" style={{ width: 400, ...style }}>
      <Select aria-label="First" options={[long]} defaultValue={long} />
      <Select aria-label="Second" options={[long]} />
      <label style={{ flex: 1 }}>
        Third <Select options={[long]} defaultValue={long} isClearable />
      </label>
      <label style={{ flex: 1 }}>
        Fourth <Select options={[long]} isMulti />
      </label>
    </div>
  );
  const widths = () => [...page.getByTestId('pair').element().children].map(box);

  const screen = await render(<Pair style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }} />);
  expect(widths()).toEqual([200, 200, 200, 200]);
  // The text still gets all of the room.
  expect(box(page.getByRole('combobox', { name: 'First' }).element())).toBe(200 - 8 - 32 - 2);

  await screen.rerender(<Pair style={{ display: 'flex' }} />);
  expect(widths().reduce((sum, width) => sum + width)).toBeLessThanOrEqual(400);
});

test('its texts start at the start on a centered page', async () => {
  await render(
    <div style={{ textAlign: 'center' }}>
      <Select aria-label="Fruit" options={fruits} />
    </div>,
  );

  await trigger.click();

  await expect.element(trigger).toHaveStyle({ textAlign: 'start' });
  await expect.element(option('Apple')).toHaveStyle({ textAlign: 'start' });
});

test('its colors follow the color scheme of the page', async () => {
  await render(<Select aria-label="Fruit" options={fruits} />);
  const colors = () => {
    const { backgroundColor, color } = getComputedStyle(trigger.element().parentElement!);
    return [backgroundColor, color];
  };
  expect(colors()).toEqual(['rgb(255, 255, 255)', 'rgb(0, 0, 0)']);

  css(':root { color-scheme: dark }');

  expect(colors()).toEqual([expect.not.stringMatching(/255|rgba/), 'rgb(255, 255, 255)']);
});

test('a theme that sets the text and the background brings the other colors along', async () => {
  css('.theme { --vselect-text: rgb(200, 0, 0); --vselect-background: rgb(0, 0, 0) }');
  await render(
    <div className="theme">
      <Select aria-label="Fruit" options={fruits} />
    </div>,
  );

  await trigger.click();

  const red = /^color\(srgb 0\.\d+ 0 0\)$/;
  expect(getComputedStyle(option('Apple').element()).backgroundColor).toMatch(red);
  expect(getComputedStyle(list.element().parentElement!).borderColor).toMatch(red);
});

test('a theme on :root wins wherever its stylesheet comes', async () => {
  const style = document.createElement('style');
  style.className = 'test-style';
  style.textContent = ':root { --vselect-height: 60px }';
  document.head.prepend(style);

  await render(<Select aria-label="Fruit" options={fruits} />);

  expect(trigger.element().parentElement!.offsetHeight).toBe(60);
});

test('renderOption renders the options in the menu', async () => {
  await render(
    <Select
      aria-label="Fruit"
      options={fruits}
      defaultValue={banana}
      renderOption={(fruit, { isSelected, searchText }) => (
        <b>{[fruit.label, isSelected && 'selected', searchText].filter(Boolean).join(', ')}</b>
      )}
    />,
  );

  await trigger.click();
  await expect.element(option('Banana, selected')).toBeVisible();
  await userEvent.keyboard('an');

  await expect.element(option('Mango, an')).toBeVisible();
  expect(trigger.element().textContent).toBe('Banana');
});

test('renderValue renders the selected option in the control', async () => {
  await render(
    <Select aria-label="Fruit" options={fruits} defaultValue={apple} renderValue={(fruit) => <b>One {fruit.value}</b>} />,
  );
  expect(trigger.element().textContent).toBe('One apple');

  await trigger.click();

  await expect.element(option('Apple')).toBeVisible();
});

test('a checkbox in an option shows whether it is selected, also when it is pressed itself', async () => {
  const checkbox = (name: string) => option(name).getByRole('checkbox');
  await render(
    <Select
      aria-label="Fruit"
      options={fruits}
      isMulti
      renderOption={(fruit, { isSelected }) => (
        <>
          <input type="checkbox" aria-label="" checked={isSelected} readOnly tabIndex={-1} />
          {fruit.label}
        </>
      )}
    />,
  );
  await trigger.click();

  await checkbox('Apple').click();
  await expect.element(option('Apple')).toHaveAttribute('aria-selected', 'true');
  await expect.element(checkbox('Apple')).toBeChecked();
  await expect.element(search).toHaveFocus();

  await option('Banana').click();
  await expect.element(checkbox('Banana')).toBeChecked();
});

test('the control grows with what renderValue shows', async () => {
  await render(
    <Select
      aria-label="Fruit"
      options={fruits}
      defaultValue={apple}
      renderValue={(fruit) => (
        <>
          <b style={{ display: 'block' }}>{fruit.label}</b>
          <small style={{ display: 'block' }}>{fruit.value}</small>
          <small style={{ display: 'block' }}>In season</small>
        </>
      )}
    />,
  );

  const control = trigger.element().parentElement!.getBoundingClientRect();
  const last = page.getByText('In season').element().getBoundingClientRect();
  expect(control.height).toBeGreaterThan(60);
  expect(last.bottom).toBeLessThanOrEqual(control.bottom - 4);
});

test('renderValue renders the tags of a multi select', async () => {
  await render(
    <Select
      aria-label="Fruit"
      options={fruits}
      isMulti
      defaultValue={[banana]}
      renderValue={(fruit) => fruit.value}
    />,
  );

  await expect.element(page.getByText('banana')).toBeVisible();
  await expect.element(page.getByRole('button', { name: 'Remove Banana' })).toBeVisible();
});

test('the mouse finds what renderValue renders, for hints and hover styles', async () => {
  const hint = (fruit: Fruit) => <span title={fruit.value}>{fruit.label}</span>;
  await render(
    <>
      <Select aria-label="Fruit" options={fruits} defaultValue={apple} renderValue={hint} />
      <Select aria-label="Fruits" options={fruits} isMulti defaultValue={[banana]} renderValue={hint} />
    </>,
  );

  for (const title of ['apple', 'banana']) {
    const element = page.getByTitle(title).element();
    const { x, y, width, height } = element.getBoundingClientRect();
    expect(document.elementFromPoint(x + width / 2, y + height / 2), title).toBe(element);
  }
});

test('menuHeader and menuFooter put something of yours in the menu', async () => {
  const onClick = vi.fn();
  await render(
    <Select
      aria-label="Fruit"
      options={numbers}
      menuHeader={<p>Fresh today</p>}
      menuFooter={<button onClick={onClick}>All fruits</button>}
    />,
  );
  const footer = page.getByRole('button', { name: 'All fruits' });
  await expect.element(footer).not.toBeInTheDocument();

  await trigger.click();
  const menu = list.element().parentElement!;
  expect(menu.firstElementChild).toHaveTextContent('Fresh today');
  expect(menu.lastElementChild).toBe(footer.element());
  expect(menu.getBoundingClientRect().height).toBeCloseTo(300, 0);
  expect(footer.element().getBoundingClientRect().bottom).toBeLessThanOrEqual(menu.getBoundingClientRect().bottom);

  await userEvent.tab();
  await expect.element(footer).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  expect(onClick).toHaveBeenCalledOnce();
  await expect.element(list).toBeVisible();
});

test('messages change every text', async () => {
  const messages = {
    loading: 'Hold on…',
    empty: 'Nothing found',
    error: 'That went wrong',
    create: (label: string) => `Add "${label}"`,
    search: 'Find',
    clear: 'Empty',
    remove: (label: string) => `Drop ${label}`,
  };
  const props = { 'aria-label': 'Fruit', options: fruits, isMulti: true as const, defaultValue: [apple], messages };
  const screen = await render(<Select {...props} />);

  await expect.element(page.getByRole('button', { name: 'Drop Apple' })).toBeVisible();
  await expect.element(page.getByRole('button', { name: 'Empty' })).toBeVisible();
  await trigger.click();
  await expect.element(page.getByRole('combobox', { name: 'Find' })).toHaveAttribute('placeholder', 'Find');
  await userEvent.keyboard('xyz');
  await expect.element(status).toHaveTextContent('Nothing found');

  await screen.rerender(<Select {...props} isLoading />);
  await expect.element(status).toHaveTextContent('Hold on…');
  await screen.rerender(<Select {...props} loadError />);
  await expect.element(status).toHaveTextContent('That went wrong');
  await screen.rerender(<Select {...props} onCreateOption={() => {}} />);
  await expect.element(option('Add "xyz"')).toBeVisible();
});

test('a link in a message works', async () => {
  await render(<Select aria-label="Fruit" options={[]} messages={{ empty: <a href="#new-fruit">Add a fruit</a> }} />);
  await trigger.click();

  await page.getByRole('link', { name: 'Add a fruit' }).click();

  await expect.poll(() => location.hash).toBe('#new-fruit');
  history.replaceState(null, '', location.pathname + location.search);
});

test('changing one message keeps the others', async () => {
  await render(<Select aria-label="Fruit" options={[]} messages={{ search: 'Find' }} />);

  await trigger.click();

  await expect.element(status).toHaveTextContent('No options');
});

test('works without the stylesheet', async () => {
  const sheets = [...document.styleSheets];
  sheets.forEach((sheet) => (sheet.disabled = true));
  const onLoadMore = vi.fn();
  const numbers = Array.from({ length: 100 }, (_, index) => ({ value: index, label: `No. ${index}` }));
  await render(<Select aria-label="Fruit" options={numbers} isMoreAvailable onLoadMore={onLoadMore} />);

  await trigger.click();
  await expect.element(search).toHaveFocus();
  expect(list.element().parentElement!.offsetHeight).toBeLessThanOrEqual(300);
  expect(onLoadMore).not.toHaveBeenCalled();

  await userEvent.keyboard('{End}');
  await expect.poll(() => onLoadMore.mock.calls.length).toBe(1);
  await expect.element(option('No. 99')).toBeInViewport();
  sheets.forEach((sheet) => (sheet.disabled = false));
});
