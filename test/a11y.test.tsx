import axe from 'axe-core';
import { expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Select } from '../src/index.js';
import { apple, banana, fruits, list, search, trigger } from './helpers.js';

const problems = async () => {
  const { violations } = await axe.run(document.body, { rules: { region: { enabled: false } } });
  return violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.html).join(' ')}`);
};

const label = <label htmlFor="fruit">Fruit</label>;

test('a single select has no accessibility problems, closed or open', async () => {
  await render(
    <>
      {label}
      <Select id="fruit" options={fruits} defaultValue={apple} isClearable name="fruit" />
    </>,
  );
  expect(await problems()).toEqual([]);

  await trigger.click();
  expect(await problems()).toEqual([]);

  await userEvent.keyboard('xyz');
  await expect.element(page.getByRole('status')).toHaveTextContent('No options');
  expect(await problems()).toEqual([]);
});

test('a multi select with groups has no accessibility problems', async () => {
  const disabled = { value: 'fig', label: 'Fig', isDisabled: true };
  await render(
    <>
      {label}
      <Select id="fruit" options={[{ label: 'All', options: [...fruits, disabled] }]} isMulti defaultValue={[apple, banana]} />
    </>,
  );
  await trigger.click();

  expect(await problems()).toEqual([]);
});

test('a select without a search box, required and empty, has no accessibility problems', async () => {
  await render(
    <>
      {label}
      <Select id="fruit" options={fruits} isSearchable={false} isRequired />
    </>,
  );
  expect(await problems()).toEqual([]);

  await trigger.click();

  expect(await problems()).toEqual([]);
});

test('icons of yours bring no accessibility problems', async () => {
  const icons = { arrow: 'v', clear: 'x', remove: 'x', check: 'x', loading: '…', search: 'o' };
  await render(
    <>
      {label}
      <Select id="fruit" options={fruits} isMulti defaultValue={[apple, banana]} isLoading icons={icons} />
    </>,
  );

  await trigger.click();

  await expect.element(list.getByText('…')).toBeVisible();
  expect(await problems()).toEqual([]);
});

test('the list and the search box have names', async () => {
  await render(
    <>
      {label}
      <Select id="fruit" options={fruits} />
    </>,
  );

  await trigger.click();

  await expect.element(list).toHaveAccessibleName('Options');
  await expect.element(search).toHaveAccessibleName('Search');
});
