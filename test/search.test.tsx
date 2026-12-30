import { expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Select } from '../src/index.js';
import { type Fruit, fruits, list, option, optionNames, search, trigger } from './helpers.js';

test('the search box in the menu has the focus once the menu is open', async () => {
  await render(<Select aria-label="Fruit" options={fruits} />);

  await trigger.click();

  await expect.element(search).toHaveFocus();
});

test('filters the options while typing', async () => {
  await render(<Select aria-label="Fruit" options={fruits} />);

  await trigger.click();
  await userEvent.keyboard('AN');

  await expect.poll(optionNames).toEqual(['Banana', 'Mango']);
});

test('finds options without typing their accents', async () => {
  const cities = [
    { value: 1, label: 'São Paulo' },
    { value: 2, label: 'Đakovo' },
  ];
  await render(<Select aria-label="Fruit" options={cities} />);

  await trigger.click();
  await userEvent.keyboard('sao p');
  await expect.poll(optionNames).toEqual(['São Paulo']);

  await search.fill('São');
  await expect.poll(optionNames).toEqual(['São Paulo']);

  await search.fill('dako');
  await expect.poll(optionNames).toEqual(['Đakovo']);
});

test('ignores spaces around the search', async () => {
  await render(<Select aria-label="Fruit" options={fruits} />);

  await trigger.click();
  await userEvent.keyboard(' app ');

  await expect.poll(optionNames).toEqual(['Apple']);
});

test('says so when nothing matches', async () => {
  await render(<Select aria-label="Fruit" options={fruits} />);
  await trigger.click();
  await expect.element(page.getByRole('status')).toBeEmptyDOMElement();

  await userEvent.keyboard('xyz');

  await expect.element(page.getByRole('status')).toHaveTextContent('No options');
});

test('starts with an empty search every time it opens', async () => {
  await render(<Select aria-label="Fruit" options={fruits} />);

  await trigger.click();
  await userEvent.keyboard('ban');
  await option('Banana').click();
  await trigger.click();

  await expect.element(search).toHaveValue('');
  expect(optionNames()).toEqual(['Apple', 'Banana', 'Cherry', 'Mango']);
});

test('typing on the closed select opens it and searches', async () => {
  await render(<Select aria-label="Fruit" options={fruits} isAutoFocused />);
  await expect.element(trigger).toHaveFocus();

  await userEvent.keyboard('ch');

  await expect.element(search).toHaveValue('ch');
  expect(optionNames()).toEqual(['Cherry']);
});

test('isSearchable={false} leaves the search box out', async () => {
  await render(<Select aria-label="Fruit" options={fruits} isSearchable={false} />);

  await trigger.click();

  await expect.element(list).toBeVisible();
  await expect.element(search).not.toBeInTheDocument();
  await expect.element(trigger).toHaveFocus();
});

test('lets matchSearch decide what matches', async () => {
  await render(
    <Select aria-label="Fruit" options={fruits} matchSearch={(fruit, text) => fruit.value.endsWith(text)} />,
  );

  await trigger.click();
  await userEvent.keyboard('e');

  await expect.poll(optionNames).toEqual(['Apple']);
});

test("with searchMode 'api' the parent searches, and the menu shows the options as they are", async () => {
  const onSearch = vi.fn();
  await render(<Select aria-label="Fruit" options={fruits} searchMode="api" onSearch={onSearch} />);

  await trigger.click();
  await userEvent.keyboard('xy');

  await expect.poll(() => onSearch.mock.calls).toEqual([['x'], ['xy']]);
  expect(optionNames()).toHaveLength(4);

  await option('Apple').click();
  expect(onSearch).toHaveBeenLastCalledWith('');
});

test('lets the parent hold the search text', async () => {
  await render(<Select aria-label="Fruit" options={fruits} searchText="man" />);

  await trigger.click();

  await expect.element(search).toHaveValue('man');
  expect(optionNames()).toEqual(['Mango']);
});

test('does not go through the labels while nothing is typed', async () => {
  const getOptionLabel = vi.fn((fruit: Fruit) => fruit.label);

  await render(<Select aria-label="Fruit" options={fruits} getOptionLabel={getOptionLabel} />);

  expect(getOptionLabel).not.toHaveBeenCalled();
});
