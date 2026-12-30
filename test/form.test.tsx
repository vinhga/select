import { expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Select } from '../src/index.js';
import { apple, banana, fruits, option, trigger } from './helpers.js';

const form = () => document.querySelector('form')!;
const submitted = () => new FormData(form()).getAll('fruit');

test('submits the value under its name', async () => {
  await render(
    <form>
      <Select aria-label="Fruit" name="fruit" options={fruits} />
    </form>,
  );
  expect(submitted()).toEqual(['']);

  await trigger.click();
  await option('Banana').click();

  await expect.poll(submitted).toEqual(['banana']);
});

test('submits each value of a multi select', async () => {
  await render(
    <form>
      <Select aria-label="Fruit" name="fruit" options={fruits} isMulti defaultValue={[apple, banana]} />
    </form>,
  );

  expect(submitted()).toEqual(['apple', 'banana']);
});

test('submits nothing for a multi select without a value', async () => {
  await render(
    <form>
      <Select aria-label="Fruit" name="fruit" options={fruits} isMulti />
    </form>,
  );

  expect(submitted()).toEqual([]);
});

test('submits nothing when it is disabled', async () => {
  await render(
    <form>
      <Select aria-label="Fruit" name="fruit" options={fruits} defaultValue={apple} isDisabled isRequired />
    </form>,
  );

  expect(submitted()).toEqual([]);
  expect(form().checkValidity()).toBe(true);
});

test('can belong to a form somewhere else on the page', async () => {
  await render(
    <>
      <form id="order" />
      <Select aria-label="Fruit" name="fruit" form="order" options={fruits} defaultValue={apple} />
    </>,
  );

  expect(submitted()).toEqual(['apple']);
});

test('stops the form until something is picked when it is required', async () => {
  const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
  await render(
    <form onSubmit={(event) => onSubmit(event.nativeEvent as SubmitEvent)}>
      <Select aria-label="Fruit" options={fruits} isRequired />
      <button>Send</button>
    </form>,
  );
  const send = page.getByRole('button', { name: 'Send' });
  await expect.element(trigger).toHaveAttribute('aria-required', 'true');

  await send.click();
  expect(onSubmit).not.toHaveBeenCalled();
  await expect.element(trigger).toHaveFocus();

  await trigger.click();
  await option('Apple').click();
  await send.click();
  await expect.poll(() => onSubmit).toHaveBeenCalledOnce();
});

test('goes back to its default value when the form is reset', async () => {
  const onChange = vi.fn();
  await render(
    <form>
      <Select aria-label="Fruit" options={fruits} defaultValue={apple} onChange={onChange} />
    </form>,
  );
  await trigger.click();
  await option('Banana').click();
  await expect.element(trigger).toHaveTextContent('Banana');

  form().reset();

  await expect.element(trigger).toHaveTextContent('Apple');
  expect(onChange).toHaveBeenCalledOnce();
});
