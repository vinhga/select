import { createRef } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Select } from '../src/index.js';
import { apple, fruits, list, option, search, trigger } from './helpers.js';

const label = <label htmlFor="fruit">Fruit</label>;

test('gives the focus back to the trigger after a pick', async () => {
  await render(<Select aria-label="Fruit" options={fruits} />);

  await trigger.click();
  await option('Banana').click();

  await expect.element(trigger).toHaveFocus();
});

test('is a stop for the Tab key in Safari too, unless you say otherwise', async () => {
  const screen = await render(<Select aria-label="Fruit" options={fruits} />);
  // On a Mac, Safari goes past any button that has no tabindex.
  await expect.element(trigger).toHaveAttribute('tabindex', '0');

  await screen.rerender(<Select aria-label="Fruit" options={fruits} tabIndex={-1} />);
  await expect.element(trigger).toHaveAttribute('tabindex', '-1');
});

test('closes on a press outside', async () => {
  await render(
    <>
      <Select aria-label="Fruit" options={fruits} />
      <p style={{ marginTop: 400 }}>Outside</p>
    </>,
  );
  await trigger.click();

  await page.getByText('Outside').click();

  await expect.element(list).not.toBeInTheDocument();
});

test('closes on a press outside that does not move the focus, as on iOS', async () => {
  await render(<Select aria-label="Fruit" options={fruits} />);
  await trigger.click();
  await expect.element(search).toHaveFocus();

  document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));

  await expect.element(list).not.toBeInTheDocument();
});

test('a press far from the select gets through and does not scroll back to it', async () => {
  const onPress = vi.fn();
  await render(
    <>
      <Select aria-label="Fruit" options={fruits} />
      <button style={{ marginTop: 3000 }} onClick={onPress}>
        Far away
      </button>
    </>,
  );
  await trigger.click();
  await expect.element(search).toHaveFocus();

  await page.getByRole('button', { name: 'Far away' }).click();

  expect(onPress).toHaveBeenCalledOnce();
  expect(window.scrollY).toBeGreaterThan(1000);
});

test('stays open when the window loses the focus', async () => {
  await render(<Select aria-label="Fruit" options={fruits} />);
  await trigger.click();
  await expect.element(search).toHaveFocus();

  // The browser fires this while the search box stays the active element.
  search.element().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));

  await expect.element(list).toBeVisible();
});

test('tells the parent when the focus enters and leaves the whole select', async () => {
  const onFocus = vi.fn();
  const onBlur = vi.fn();
  await render(
    <>
      <Select aria-label="Fruit" options={fruits} onFocus={onFocus} onBlur={onBlur} />
      <button>Next</button>
    </>,
  );

  await trigger.click();
  await option('Banana').click();
  await trigger.click();
  await userEvent.keyboard('{Escape}');
  expect(onFocus).toHaveBeenCalledOnce();
  expect(onBlur).not.toHaveBeenCalled();

  await page.getByRole('button', { name: 'Next' }).click();
  expect(onBlur).toHaveBeenCalledOnce();
});

test('clearing leaves the focus on the trigger and the menu closed', async () => {
  await render(<Select aria-label="Fruit" options={fruits} defaultValue={apple} isClearable />);

  await page.getByRole('button', { name: 'Clear' }).click();

  await expect.element(trigger).toHaveFocus();
  await expect.element(list).not.toBeInTheDocument();
});

test('a label names it and gives it the focus, like a native field', async () => {
  await render(
    <>
      {label}
      <Select id="fruit" options={fruits} />
    </>,
  );

  await page.getByText('Fruit').click();

  await expect.element(trigger).toHaveFocus();
  await expect.element(list).not.toBeInTheDocument();
});

test('a press on its label closes the menu, and does not open it again', async () => {
  const onOpenChange = vi.fn();
  await render(
    <>
      {label}
      <Select id="fruit" options={fruits} onOpenChange={onOpenChange} />
    </>,
  );
  await trigger.click();

  await page.getByText('Fruit').click();

  await expect.element(trigger).toHaveFocus();
  expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
});

test('a link in its label works', async () => {
  await render(
    <>
      <label htmlFor="fruit">
        Fruit <a href="#help">Help</a>
      </label>
      <Select id="fruit" options={fruits} />
    </>,
  );

  await page.getByRole('link', { name: 'Help' }).click();

  expect(location.hash).toBe('#help');
});

test('stays closed after a pick inside a wrapping label', async () => {
  await render(
    <label>
      Fruit
      <Select options={fruits} />
    </label>,
  );
  await page.getByRole('combobox').click();

  await option('Banana').click();

  await expect.element(page.getByRole('combobox')).toHaveTextContent('Banana');
  await expect.element(list).not.toBeInTheDocument();
});

test('its ref is the trigger button', async () => {
  const ref = createRef<HTMLButtonElement>();
  await render(<Select aria-label="Fruit" options={fruits} ref={ref} />);

  ref.current?.focus();

  await expect.element(trigger).toHaveFocus();
});

test.each([
  { style: undefined, width: '2px' },
  { style: { '--vselect-outline-width': '1px' }, width: '1px' },
])('keeps a $width focus ring while the menu is open', async ({ style, width }) => {
  await render(<Select aria-label="Fruit" options={fruits} style={style} />);
  const ring = () => getComputedStyle(trigger.element().parentElement!);
  expect(ring().outlineStyle).toBe('none');

  await userEvent.tab();
  expect(ring().outlineWidth).toBe(width);

  await userEvent.keyboard('{Enter}');
  await expect.element(search).toHaveFocus();
  expect(ring().outlineWidth).toBe(width);
});

describe('the focus ring on a closed select', () => {
  const ring = () => getComputedStyle(trigger.element().parentElement!).outlineStyle;

  test('is not there after a pick with the mouse', async () => {
    await render(<Select aria-label="Fruit" options={fruits} />);

    await trigger.click();
    await option('Banana').click();

    await expect.element(trigger).toHaveFocus();
    expect(ring()).toBe('none');
  });

  test('is not there after a search and a pick with the mouse', async () => {
    await render(<Select aria-label="Fruit" options={fruits} />);

    await trigger.click();
    await userEvent.keyboard('ban');
    await option('Banana').click();

    await expect.element(trigger).toHaveFocus();
    expect(ring()).toBe('none');
  });

  test('is not there after a second press closes the menu', async () => {
    await render(<Select aria-label="Fruit" options={fruits} />);

    await trigger.click();
    await trigger.click();

    await expect.element(trigger).toHaveFocus();
    expect(ring()).toBe('none');
  });

  test('is not there after the button that clears it', async () => {
    await render(<Select aria-label="Fruit" options={fruits} defaultValue={apple} isClearable />);

    await page.getByRole('button', { name: 'Clear' }).click();

    await expect.element(trigger).toHaveFocus();
    expect(ring()).toBe('none');
  });

  test('is not there after a press on its label', async () => {
    await render(
      <>
        {label}
        <Select id="fruit" options={fruits} />
      </>,
    );

    await trigger.click();
    await userEvent.keyboard('ban');
    await page.getByText('Fruit').click();

    await expect.element(trigger).toHaveFocus();
    expect(ring()).toBe('none');
  });

  test('is there for the keyboard', async () => {
    await render(<Select aria-label="Fruit" options={fruits} />);

    await userEvent.tab();
    await expect.element(trigger).toHaveFocus();
    expect(ring()).toBe('solid');

    await userEvent.keyboard('{Enter}{ArrowDown}{Enter}');
    await expect.element(trigger).toHaveTextContent('Banana');
    expect(ring()).toBe('solid');
  });
});
