import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { Select } from '../src/index.js';
import { apple, fruits, list, option, trigger } from './helpers.js';

test('takes over the markup that the server rendered', async () => {
  const onError = vi.spyOn(console, 'error');
  const select = <Select aria-label="Fruit" options={fruits} defaultValue={apple} name="fruit" isOpenByDefault />;
  const container = document.body.appendChild(document.createElement('div'));
  container.innerHTML = renderToString(select);
  await expect.element(page.getByText('Apple').first()).toBeVisible();
  // The menu has no place yet, and Safari 17 would not move it any more.
  expect(container.querySelector('[role=listbox]')).not.toBeVisible();

  const root = hydrateRoot(container, select);
  await expect.element(list).toBeVisible();
  await option('Banana').click();

  await expect.element(trigger).toHaveTextContent('Banana');
  expect(onError).not.toHaveBeenCalled();
  root.unmount();
  container.remove();
});
