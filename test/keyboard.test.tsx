import { useEffect, useRef } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Select } from '../src/index.js';
import { activeOption, apple, banana, cherry, fruits, list, mango, option, optionNames, search, trigger } from './helpers.js';

const numbers = Array.from({ length: 100 }, (_, index) => ({ value: index, label: `No. ${index}` }));

const press = (keys: string) => userEvent.keyboard(keys);

test.each(['{ArrowDown}', '{ArrowUp}', '{Enter}', '[Space]'])('opens with %s', async (key) => {
  await render(<Select aria-label="Fruit" options={fruits} isAutoFocused />);

  await press(key);

  await expect.element(list).toBeVisible();
  await expect.element(search).toHaveValue('');
});

test('starts on the first option', async () => {
  await render(<Select aria-label="Fruit" options={fruits} isAutoFocused />);

  await press('{ArrowDown}');

  await expect.poll(activeOption).toBe('Apple');
});

test('starts on the selected option', async () => {
  await render(<Select aria-label="Fruit" options={fruits} defaultValue={cherry} isAutoFocused />);

  await press('{ArrowDown}');

  await expect.poll(activeOption).toBe('Cherry');
});

test('moves with the arrow keys and picks with Enter', async () => {
  const onChange = vi.fn();
  await render(<Select aria-label="Fruit" options={fruits} onChange={onChange} isAutoFocused />);

  await press('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowUp}{Enter}');

  expect(onChange).toHaveBeenCalledExactlyOnceWith(banana);
  await expect.element(list).not.toBeInTheDocument();
  await expect.element(trigger).toHaveFocus();
});

test('steps over disabled options', async () => {
  const disabled = { isDisabled: true };
  const options = [{ ...apple, ...disabled }, banana, { ...cherry, ...disabled }, mango];
  await render(<Select aria-label="Fruit" options={options} isAutoFocused />);

  await press('{ArrowDown}');
  await expect.poll(activeOption).toBe('Banana');
  await press('{ArrowDown}');
  await expect.poll(activeOption).toBe('Mango');
  await press('{Home}');
  await expect.poll(activeOption).toBe('Banana');
});

test('stops at both ends of the list', async () => {
  await render(<Select aria-label="Fruit" options={fruits} isAutoFocused />);

  await press('{ArrowDown}{ArrowUp}');
  await expect.poll(activeOption).toBe('Apple');
  await press('{End}{ArrowDown}');
  await expect.poll(activeOption).toBe('Mango');
});

test('Home and End move the caret once there is a search', async () => {
  await render(<Select aria-label="Fruit" options={fruits} isAutoFocused />);

  await press('{ArrowDown}');
  await press('an{Home}b{End}a');

  await expect.element(search).toHaveValue('bana');
});

test('PageDown and PageUp move ten options at a time', async () => {
  await render(<Select aria-label="Fruit" options={numbers.slice(0, 25)} isAutoFocused />);

  await press('{ArrowDown}{PageDown}');
  await expect.poll(activeOption).toBe('No. 10');
  await press('{PageDown}{PageDown}');
  await expect.poll(activeOption).toBe('No. 24');
  await press('{PageUp}');
  await expect.poll(activeOption).toBe('No. 14');
});

test('goes back to the first match when the search changes', async () => {
  await render(<Select aria-label="Fruit" options={fruits} defaultValue={mango} isAutoFocused />);

  await press('{ArrowDown}');
  await expect.poll(activeOption).toBe('Mango');
  await press('an');

  await expect.poll(activeOption).toBe('Banana');
});

test('has nothing to pick when nothing matches', async () => {
  const onChange = vi.fn();
  await render(<Select aria-label="Fruit" options={fruits} onChange={onChange} isAutoFocused />);

  await press('xyz{Enter}');

  expect(onChange).not.toHaveBeenCalled();
  await expect.element(list).toBeInTheDocument();
});

test('keeps the active option in view', async () => {
  await render(<Select aria-label="Fruit" options={numbers} defaultValue={numbers[70]} isAutoFocused />);

  await press('{ArrowDown}');
  await expect.element(option('No. 70')).toBeInViewport();
  await press('{End}');
  await expect.element(option('No. 99')).toBeInViewport();
  await press('{Home}');
  await expect.element(option('No. 0')).toBeInViewport();
});

test('keeps the first enabled match in view after a search', async () => {
  const options = numbers.map((option) => ({ ...option, isDisabled: option.value < 20 }));
  await render(<Select aria-label="Fruit" options={options} isAutoFocused />);

  await press('{ArrowDown}No');

  await expect.poll(activeOption).toBe('No. 20');
  await expect.element(option('No. 20')).toBeInViewport();
});

test('hovering an option makes it the active one', async () => {
  await render(<Select aria-label="Fruit" options={fruits} />);

  await trigger.click();
  await option('Cherry').hover();

  await expect.poll(activeOption).toBe('Cherry');
});

test('hovering a disabled option changes nothing', async () => {
  const onChange = vi.fn();
  const options = [apple, { ...banana, isDisabled: true }, cherry];
  await render(<Select aria-label="Fruit" options={options} onChange={onChange} />);

  await trigger.click();
  await option('Banana').hover();
  await press('{Enter}');

  expect(onChange).toHaveBeenCalledExactlyOnceWith(apple);
});

test('a mouse at rest does not take over when the list scrolls under it', async () => {
  await render(<Select aria-label="Fruit" options={numbers} />);
  await trigger.click();
  await option('No. 3').hover();

  await press('{PageDown}{PageDown}');
  await new Promise((resolve) => setTimeout(resolve, 200));

  expect(activeOption()).toBe('No. 23');
});

test('holding Enter opens the menu or picks, but not both', async () => {
  const onChange = vi.fn();
  await render(<Select aria-label="Fruit" options={fruits} onChange={onChange} isAutoFocused />);

  await press('{Enter>5/}');
  await expect.element(list).toBeInTheDocument();
  expect(onChange).not.toHaveBeenCalled();

  await press('{Enter>5/}');
  await expect.element(list).not.toBeInTheDocument();
  expect(onChange).toHaveBeenCalledExactlyOnceWith(apple);
});

test('Escape closes the menu and nothing around it', async () => {
  function Dialog() {
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => dialog.current?.showModal(), []);
    return (
      <dialog ref={dialog}>
        <Select aria-label="Fruit" options={fruits} />
      </dialog>
    );
  }
  await render(<Dialog />);
  await trigger.click();

  await press('{Escape}');
  await expect.element(list).not.toBeInTheDocument();
  await expect.element(trigger).toHaveFocus();
  await expect.element(page.getByRole('dialog')).toBeVisible();

  await press('{Escape}');
  await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
});

describe('Tab', () => {
  const Form = () => (
    <>
      <input aria-label="Before" />
      <Select aria-label="Fruit" options={fruits} />
      <input aria-label="After" />
    </>
  );

  test('goes on to the next field', async () => {
    await render(<Form />);
    await trigger.click();

    await userEvent.tab();

    await expect.element(page.getByLabelText('After')).toHaveFocus();
    await expect.element(list).not.toBeInTheDocument();
  });

  test('goes back to the previous field with Shift', async () => {
    await render(<Form />);
    await trigger.click();

    await userEvent.tab({ shift: true });

    await expect.element(page.getByLabelText('Before')).toHaveFocus();
    await expect.element(list).not.toBeInTheDocument();
  });

  test('Shift+Tab reaches controls above the search before leaving the menu', async () => {
    await render(
      <>
        <input aria-label="Before" />
        <Select aria-label="Fruit" options={fruits} menuHeader={<button tabIndex={0}>All fruits</button>} />
      </>,
    );
    await trigger.click();

    await userEvent.tab({ shift: true });
    await expect.element(page.getByRole('button', { name: 'All fruits' })).toHaveFocus();

    await userEvent.tab({ shift: true });
    await expect.element(page.getByLabelText('Before')).toHaveFocus();
    await expect.element(list).not.toBeInTheDocument();
  });
});

test('Enter does not submit the form around it', async () => {
  const onSubmit = vi.fn((event: Event) => event.preventDefault());
  await render(
    <form onSubmit={(event) => onSubmit(event.nativeEvent)}>
      <Select aria-label="Fruit" options={fruits} />
    </form>,
  );
  await trigger.click();

  await press('xyz{Enter}');
  await search.clear();
  await press('{Enter}');

  expect(onSubmit).not.toHaveBeenCalled();
});

test('leaves the keys to an input method that is composing', async () => {
  const onChange = vi.fn();
  await render(<Select aria-label="Fruit" options={fruits} onChange={onChange} />);
  await trigger.click();

  const enter = new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, bubbles: true, cancelable: true });
  search.element().dispatchEvent(enter);

  expect(enter.defaultPrevented).toBe(false);
  expect(onChange).not.toHaveBeenCalled();
});

describe('without a search box', () => {
  const Plain = (props: { onChange?: (value: unknown) => void }) => (
    <Select aria-label="Fruit" options={fruits} isSearchable={false} isAutoFocused {...props} />
  );

  test.each(['{Enter}', '[Space]'])('picks with %s and stays closed', async (key) => {
    const onChange = vi.fn();
    await render(<Plain onChange={onChange} />);

    await press('{ArrowDown}{ArrowDown}');
    await expect.poll(activeOption).toBe('Banana');
    await press(key);

    expect(onChange).toHaveBeenCalledExactlyOnceWith(banana);
    await expect.element(list).not.toBeInTheDocument();
  });

  test('typing opens the menu and jumps to the option that starts with it', async () => {
    await render(<Plain />);

    await press('ch');

    await expect.poll(activeOption).toBe('Cherry');
    expect(optionNames()).toHaveLength(4);
  });

  test('typing starts over when the menu reopens right away', async () => {
    await render(<Plain />);

    await press('b{Escape}c{Enter}');

    await expect.element(trigger).toHaveTextContent('Cherry');
  });

  test('typing the same letter again goes to the next match, with or without a pause', async () => {
    const options = [apple, { value: 'avocado', label: 'Avocado' }, banana];
    vi.useFakeTimers({ toFake: ['Date'] });
    await render(<Select aria-label="Fruit" options={options} isSearchable={false} isAutoFocused />);

    await press('a');
    await expect.poll(activeOption).toBe('Apple');
    await press('a');
    await expect.poll(activeOption).toBe('Avocado');
    vi.setSystemTime(Date.now() + 1000);
    await press('a');
    await expect.poll(activeOption).toBe('Apple');
    vi.useRealTimers();
  });

  test('Space is a letter while typing, and picks after a pause', async () => {
    const onChange = vi.fn();
    const options = ['New Jersey', 'New York'].map((label) => ({ value: label, label }));
    vi.useFakeTimers({ toFake: ['Date'] });
    await render(<Select aria-label="Fruit" options={options} onChange={onChange} isSearchable={false} isAutoFocused />);

    await press('new y');
    await expect.poll(activeOption).toBe('New York');
    expect(onChange).not.toHaveBeenCalled();

    vi.setSystemTime(Date.now() + 1000);
    await press('[Space]');
    expect(onChange).toHaveBeenCalledExactlyOnceWith(options[1]);
    vi.useRealTimers();
  });
});
