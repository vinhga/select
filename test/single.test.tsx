import { useState } from 'react';
import { expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Select } from '../src/index.js';
import { apple, banana, type Fruit, fruits, list, option, optionNames, search, trigger } from './helpers.js';

test('shows the placeholder until something is picked', async () => {
  await render(<Select aria-label="Fruit" options={fruits} placeholder="Pick one" />);

  await expect.element(trigger).toHaveTextContent('Pick one');
});

test('lists the options when it is clicked', async () => {
  await render(<Select aria-label="Fruit" options={fruits} />);
  await expect.element(list).not.toBeInTheDocument();

  await trigger.click();

  await expect.element(list).toBeVisible();
  expect(optionNames()).toEqual(['Apple', 'Banana', 'Cherry', 'Mango']);
});

test('closes when it is clicked again', async () => {
  await render(<Select aria-label="Fruit" options={fruits} />);

  await trigger.click();
  await trigger.click();

  await expect.element(list).not.toBeInTheDocument();
});

test('picks an option and closes', async () => {
  const onChange = vi.fn();
  await render(<Select aria-label="Fruit" options={fruits} onChange={onChange} />);

  await trigger.click();
  await option('Banana').click();

  expect(onChange).toHaveBeenCalledExactlyOnceWith(banana);
  await expect.element(trigger).toHaveTextContent('Banana');
  await expect.element(list).not.toBeInTheDocument();
});

test('starts from the default value', async () => {
  await render(<Select aria-label="Fruit" options={fruits} defaultValue={apple} />);
  await expect.element(trigger).toHaveTextContent('Apple');

  await trigger.click();

  await expect.element(option('Apple')).toHaveAttribute('aria-selected', 'true');
  await expect.element(option('Banana')).toHaveAttribute('aria-selected', 'false');
});

test('leaves the value to the parent when it is controlled', async () => {
  const screen = await render(<Select aria-label="Fruit" options={fruits} value={apple} />);

  await trigger.click();
  await option('Banana').click();
  await expect.element(trigger).toHaveTextContent('Apple');

  await screen.rerender(<Select aria-label="Fruit" options={fruits} value={null} placeholder="Pick one" />);
  await expect.element(trigger).toHaveTextContent('Pick one');
});

test('picking the selected option again only closes', async () => {
  const onChange = vi.fn();
  await render(<Select aria-label="Fruit" options={fruits} defaultValue={apple} onChange={onChange} />);

  await trigger.click();
  await option('Apple').click();

  expect(onChange).not.toHaveBeenCalled();
  await expect.element(list).not.toBeInTheDocument();
});

test('clears the value when it is clearable', async () => {
  const onChange = vi.fn();
  await render(
    <Select aria-label="Fruit" options={fruits} defaultValue={apple} isClearable placeholder="Pick one" onChange={onChange} />,
  );
  const clear = page.getByRole('button', { name: 'Clear' });

  await clear.click();

  expect(onChange).toHaveBeenCalledExactlyOnceWith(null);
  await expect.element(trigger).toHaveTextContent('Pick one');
  await expect.element(clear).not.toBeInTheDocument();
});

test('has no clear button unless it is clearable', async () => {
  await render(<Select aria-label="Fruit" options={fruits} defaultValue={apple} />);

  await expect.element(page.getByRole('button', { name: 'Clear' })).not.toBeInTheDocument();
});

test('does not open when it is disabled', async () => {
  await render(<Select aria-label="Fruit" options={fruits} defaultValue={apple} isClearable isDisabled />);

  await expect.element(trigger).toBeDisabled();
  await expect.element(page.getByRole('button', { name: 'Clear' })).not.toBeInTheDocument();
});

test('stays closed while disabled even when the parent requests an open menu', async () => {
  const props = { 'aria-label': 'Fruit', options: fruits, isDisabled: true };
  const screen = await render(<Select {...props} />);

  await screen.rerender(<Select {...props} isOpen />);

  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect.element(list).not.toBeInTheDocument();
});

test('does not pick a disabled option', async () => {
  const onChange = vi.fn();
  const options = [apple, { ...banana, isDisabled: true }];
  await render(<Select aria-label="Fruit" options={options} onChange={onChange} />);

  await trigger.click();
  await expect.element(option('Banana')).toHaveAttribute('aria-disabled', 'true');
  await option('Banana').click({ force: true });

  expect(onChange).not.toHaveBeenCalled();
  await expect.element(list).toBeVisible();
});

test('reads labels and values from any kind of object', async () => {
  const users = [
    { id: 1, name: 'Ann' },
    { id: 2, name: 'Bob' },
  ];
  await render(
    <Select
      aria-label="Fruit"
      options={users}
      defaultValue={{ id: 2, name: 'Bob' }}
      getOptionLabel={(user) => user.name}
      getOptionId={(user) => user.id}
    />,
  );

  await trigger.click();

  await expect.element(option('Ann')).toHaveAttribute('aria-selected', 'false');
  await expect.element(option('Bob')).toHaveAttribute('aria-selected', 'true');
});

test.each([
  { kind: 'strings', options: ['2025', '2026'] },
  { kind: 'numbers', options: [2025, 2026] },
  { kind: 'objects with a number for a label', options: [2025, 2026].map((year) => ({ value: year, label: year })) },
])('the options can be $kind', async ({ options }) => {
  const onChange = vi.fn();
  await render(<Select aria-label="Fruit" options={options as unknown[]} onChange={onChange} />);

  await trigger.click();
  expect(optionNames()).toEqual(['2025', '2026']);
  await userEvent.keyboard('26{Enter}');

  expect(onChange).toHaveBeenCalledExactlyOnceWith(options[1]);
  await expect.element(trigger).toHaveTextContent('2026');
});

test('opens while the options are still on their way', async () => {
  const screen = await render(<Select aria-label="Fruit" options={undefined} isLoading />);
  await trigger.click();
  await expect.element(page.getByRole('status')).toHaveTextContent('Loading…');

  await screen.rerender(<Select aria-label="Fruit" options={fruits} />);

  expect(optionNames()).toEqual(['Apple', 'Banana', 'Cherry', 'Mango']);
});

test('lets the parent open and close the menu', async () => {
  function Controlled() {
    const [isOpen, setIsOpen] = useState(false);
    const [value, setValue] = useState<Fruit | null>(null);
    return (
      <>
        <button onClick={() => setIsOpen(true)}>Open it</button>
        <Select
          aria-label="Fruit"
          options={fruits}
          value={value}
          onChange={setValue}
          isOpen={isOpen}
          onOpenChange={setIsOpen}
        />
      </>
    );
  }
  await render(<Controlled />);

  await page.getByRole('button', { name: 'Open it' }).click();
  await option('Cherry').click();

  await expect.element(trigger).toHaveTextContent('Cherry');
  await expect.element(list).not.toBeInTheDocument();
});

test('a parent that closes the menu itself finds it as new, and the focus on the trigger', async () => {
  const props = { 'aria-label': 'Fruit', options: fruits };
  const screen = await render(<Select {...props} isOpen />);
  await expect.element(search).toHaveFocus();
  await userEvent.keyboard('ban');
  await expect.poll(optionNames).toEqual(['Banana']);

  await screen.rerender(<Select {...props} isOpen={false} />);
  await expect.element(trigger).toHaveFocus();

  await screen.rerender(<Select {...props} isOpen />);
  await expect.element(search).toHaveValue('');
  expect(optionNames()).toHaveLength(4);
});

test('a parent can start with a search text', async () => {
  const onSearch = vi.fn();
  await render(<Select aria-label="Fruit" options={fruits} searchText="ban" onSearch={onSearch} />);

  await trigger.click();

  await expect.poll(optionNames).toEqual(['Banana']);
  expect(onSearch).not.toHaveBeenCalled();
});

test('closes when it gets disabled, and stays closed after that', async () => {
  const onOpenChange = vi.fn();
  const props = { 'aria-label': 'Fruit', options: fruits, onOpenChange };
  const screen = await render(<Select {...props} />);
  await trigger.click();
  await expect.element(list).toBeVisible();
  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true);

  await screen.rerender(<Select {...props} isDisabled />);
  await expect.element(list).not.toBeInTheDocument();
  expect(onOpenChange).toHaveBeenCalledTimes(2);
  expect(onOpenChange).toHaveBeenLastCalledWith(false);

  await screen.rerender(<Select {...props} />);
  await expect.element(trigger).toBeEnabled();
  await expect.element(list).not.toBeInTheDocument();
});

test('Backspace clears it when it is clearable', async () => {
  const onChange = vi.fn();
  const props = { 'aria-label': 'Fruit', options: fruits, defaultValue: apple, onChange, isAutoFocused: true };
  const screen = await render(<Select {...props} />);
  await userEvent.keyboard('{Backspace}');
  expect(onChange).not.toHaveBeenCalled();

  await screen.rerender(<Select {...props} isClearable />);
  await userEvent.keyboard('{Backspace}');
  expect(onChange).toHaveBeenCalledExactlyOnceWith(null);
});

test('Backspace never takes the browser back a page', async () => {
  await render(<Select aria-label="Fruit" options={fruits} isAutoFocused />);
  const isPrevented = vi.fn((event: KeyboardEvent) => event.defaultPrevented);
  window.addEventListener('keydown', isPrevented, { once: true });

  await userEvent.keyboard('{Backspace}');

  expect(isPrevented).toHaveReturnedWith(true);
});

test('does not render again when only the page around it changes', async () => {
  const renderValue = vi.fn((fruit: Fruit) => fruit.label);
  function App() {
    const [count, setCount] = useState(0);
    return (
      <>
        <button onClick={() => setCount(count + 1)}>Clicked {count}</button>
        <Select aria-label="Fruit" options={fruits} defaultValue={apple} renderValue={renderValue} />
      </>
    );
  }
  await render(<App />);
  renderValue.mockClear();

  await page.getByRole('button', { name: 'Clicked 0' }).click();

  await expect.element(page.getByRole('button', { name: 'Clicked 1' })).toBeVisible();
  expect(renderValue).not.toHaveBeenCalled();
});
