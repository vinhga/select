import { useState } from 'react';
import { expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Select } from '../src/index.js';
import { activeOption, apple, type Fruit, fruits, list, optionNames, search, trigger } from './helpers.js';

const createRow = page.getByRole('option', { name: /^Create/ });

test('offers to create what was typed', async () => {
  const onCreateOption = vi.fn();
  await render(<Select aria-label="Fruit" options={fruits} onCreateOption={onCreateOption} />);
  await trigger.click();
  await expect.element(createRow).not.toBeInTheDocument();

  await userEvent.keyboard(' Kiwi ');
  await expect.element(createRow).toHaveTextContent('Create "Kiwi"');
  await createRow.click();

  expect(onCreateOption).toHaveBeenCalledExactlyOnceWith('Kiwi');
  await expect.element(list).not.toBeInTheDocument();
});

test('has a class of its own, next to that of an option', async () => {
  const classNames = { option: 'my-option', create: 'my-create' };
  await render(<Select aria-label="Fruit" options={fruits} onCreateOption={() => {}} classNames={classNames} />);
  await trigger.click();

  await userEvent.keyboard('Kiwi');

  await expect.element(createRow).toHaveClass('vselect-option', 'my-option', 'vselect-create', 'my-create');
});

test('comes after the matches, and Enter picks it when there are none', async () => {
  const onCreateOption = vi.fn();
  await render(<Select aria-label="Fruit" options={fruits} onCreateOption={onCreateOption} isAutoFocused />);

  await userEvent.keyboard('an');
  await expect.poll(optionNames).toEqual(['Banana', 'Mango', 'Create "an"']);
  await userEvent.keyboard('{End}');
  await userEvent.keyboard('{ArrowDown}{ArrowDown}');
  await expect.poll(activeOption).toBe('Create "an"');

  await userEvent.keyboard('dy{Enter}');
  expect(onCreateOption).toHaveBeenCalledExactlyOnceWith('andy');
});

test('is not offered for something that is already there', async () => {
  const kiwi = { value: 'kiwi', label: 'Kiwi' };
  await render(
    <Select aria-label="Fruit" options={fruits} isMulti defaultValue={[kiwi]} onCreateOption={() => {}} isAutoFocused />,
  );

  await userEvent.keyboard('apple');
  await expect.poll(optionNames).toEqual(['Apple']);

  await search.fill('KIWI');
  await expect.element(page.getByRole('status')).toHaveTextContent('No options');
  await expect.element(createRow).not.toBeInTheDocument();
});

test('waits until the options are loaded', async () => {
  await render(<Select aria-label="Fruit" options={[]} isLoading onCreateOption={() => {}} isAutoFocused />);

  await userEvent.keyboard('Kiwi');

  await expect.element(page.getByRole('status')).toHaveTextContent('Loading…');
  await expect.element(createRow).not.toBeInTheDocument();
});

test('typing without a search box can reach a creation row supplied by the parent', async () => {
  const onCreateOption = vi.fn();
  await render(
    <Select
      aria-label="Fruit"
      options={fruits}
      searchText="Kiwi"
      searchMode="api"
      isSearchable={false}
      onCreateOption={onCreateOption}
      isAutoFocused
    />,
  );

  await userEvent.keyboard('k{Enter}');

  expect(onCreateOption).toHaveBeenCalledExactlyOnceWith('Kiwi');
});

test('a multi select is ready for the next one after creating', async () => {
  function Tags() {
    const [options, setOptions] = useState<Fruit[]>(fruits);
    const [value, setValue] = useState<Fruit[]>([apple]);
    const create = (label: string) => {
      const option = { value: label.toLowerCase(), label };
      setOptions([...options, option]);
      setValue([...value, option]);
    };
    return (
      <Select aria-label="Fruit" options={options} isMulti value={value} onChange={setValue} onCreateOption={create} />
    );
  }
  await render(<Tags />);
  await trigger.click();

  await userEvent.keyboard('Kiwi{Enter}');

  await expect.element(page.getByRole('button', { name: 'Remove Kiwi' })).toBeVisible();
  await expect.element(search).toHaveValue('');
  await expect.element(search).toHaveFocus();
  expect(optionNames()).toEqual(['Apple', 'Banana', 'Cherry', 'Mango', 'Kiwi']);
});
