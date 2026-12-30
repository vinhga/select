import { expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Select } from '../src/index.js';
import { activeOption, apple, banana, cherry, mango, option, optionNames, trigger } from './helpers.js';

const groups = [
  { label: 'Red', options: [apple, cherry] },
  { label: 'Yellow', options: [banana, mango] },
];
const group = (name: string) => page.getByRole('group', { name });
const groupNames = () => page.getByRole('group').elements().map((element) => element.firstElementChild!.textContent);

test('lists the options of each group under its label', async () => {
  await render(<Select aria-label="Fruit" options={groups} />);

  await trigger.click();

  await expect.element(group('Red').getByRole('option', { name: 'Cherry' })).toBeVisible();
  await expect.element(group('Yellow').getByRole('option', { name: 'Mango' })).toBeVisible();
  expect(groupNames()).toEqual(['Red', 'Yellow']);
});

test('takes options outside any group too', async () => {
  await render(<Select aria-label="Fruit" options={[mango, { label: 'Red', options: [apple] }, banana]} />);

  await trigger.click();

  expect(optionNames()).toEqual(['Mango', 'Apple', 'Banana']);
  expect(groupNames()).toEqual(['Red']);
});

test('an option can have options of its own', async () => {
  const questions = [{ id: 1, text: 'Tea or coffee?', options: ['Tea', 'Coffee'] }];
  await render(
    <Select aria-label="Fruit" options={questions} getOptionLabel={({ text }) => text} getOptionId={({ id }) => id} />,
  );

  await trigger.click();

  expect(optionNames()).toEqual(['Tea or coffee?']);
});

test('a search leaves out the groups without a match', async () => {
  await render(<Select aria-label="Fruit" options={groups} />);
  await trigger.click();

  await userEvent.keyboard('cher');

  await expect.poll(groupNames).toEqual(['Red']);
  expect(optionNames()).toEqual(['Cherry']);
});

test('the keyboard goes through the groups as one list', async () => {
  const onChange = vi.fn();
  await render(<Select aria-label="Fruit" options={groups} onChange={onChange} isAutoFocused />);

  await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
  await expect.poll(activeOption).toBe('Banana');
  await userEvent.keyboard('{Enter}');

  expect(onChange).toHaveBeenCalledExactlyOnceWith(banana);
});

test('the same option can be in two groups', async () => {
  const twice = [
    { label: 'Recent', options: [banana] },
    { label: 'All', options: [apple, banana, cherry] },
  ];
  await render(<Select aria-label="Fruit" options={twice} isAutoFocused />);

  await userEvent.keyboard('{ArrowDown}');
  await expect.poll(activeOption).toBe('Banana');
  await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');

  await expect.poll(activeOption).toBe('Cherry');
});

test('disabled options in a group cannot be picked', async () => {
  await render(<Select aria-label="Fruit" options={[{ label: 'Red', options: [{ ...apple, isDisabled: true }] }]} />);

  await trigger.click();

  await expect.element(option('Apple')).toHaveAttribute('aria-disabled', 'true');
});
