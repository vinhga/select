import { expect, test } from 'vitest';
import { render } from 'vitest-browser-react';
import { Select } from '../src/index.js';
import { apple, banana, fruits, list, trigger } from './helpers.js';

/** How many elements it takes, and how deep they go. */
const size = (root: Element) => {
  const depth = (element: Element): number => 1 + Math.max(0, ...[...element.children].map(depth));
  return { elements: root.querySelectorAll('*').length + 1, depth: depth(root) };
};
const control = () => trigger.element().parentElement!;

test('a single select is two elements', async () => {
  await render(<Select aria-label="Fruit" options={fruits} defaultValue={apple} />);

  expect(size(control())).toEqual({ elements: 2, depth: 2 });
});

test('a tag is two elements', async () => {
  await render(<Select aria-label="Fruit" options={fruits} isMulti defaultValue={[apple, banana]} />);

  // The control, the trigger, the clear button and two for each tag.
  expect(size(control())).toEqual({ elements: 7, depth: 3 });
});

test('an option is one element', async () => {
  await render(<Select aria-label="Fruit" options={fruits} />);

  await trigger.click();

  expect(size(list.element())).toEqual({ elements: 1 + fruits.length, depth: 2 });
  // The control, the trigger, the menu, the search box with its input, the status line and the list with its options.
  expect(size(control())).toEqual({ elements: 6 + 1 + fruits.length, depth: 4 });
});
