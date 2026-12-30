import { expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { useSelect } from '../src/index.js';
import { activeOption, apple, banana, cherry, type Fruit, fruits, list, mango, option, trigger } from './helpers.js';

interface FilterProps {
  onChange?: (value: Fruit[]) => void;
  onApply?: () => void;
}

/** A filter button with its own elements and its own buttons in the menu. */
function Filter({ onChange, onApply }: FilterProps) {
  const select = useSelect({ options: fruits, isMulti: true, onChange, 'aria-label': 'Fruit' });
  const apply = () => {
    onApply?.();
    select.close();
  };
  return (
    <section {...select.rootProps}>
      <button {...select.triggerProps}>{select.selected.length} selected</button>
      {select.isOpen && (
        <aside {...select.menuProps}>
          <input {...select.searchProps} aria-label="Search" />
          <ul {...select.listProps} aria-label="Fruits">
            {select.options.map((fruit, index) => (
              <li key={fruit.value} {...select.getOptionProps(index)}>
                {fruit.label}
              </li>
            ))}
          </ul>
          <textarea aria-label="Note" />
          <button onClick={apply}>Apply</button>
        </aside>
      )}
    </section>
  );
}

const applyButton = page.getByRole('button', { name: 'Apply' });
const note = page.getByRole('textbox', { name: 'Note' });

test('works with your own elements', async () => {
  await render(<Filter />);

  await trigger.click();
  await userEvent.keyboard('an{ArrowDown}{Enter}');
  await option('Banana').click();

  await expect.element(trigger).toHaveTextContent('2 selected');
  await expect.element(list).toBeVisible();
});

test('the Tab key gets to your own controls in the menu, and they get their own keys', async () => {
  const onChange = vi.fn();
  const onApply = vi.fn();
  await render(<Filter onChange={onChange} onApply={onApply} />);
  await trigger.click();

  await userEvent.tab();
  await expect.element(note).toHaveFocus();
  await userEvent.keyboard('hi{Backspace}');
  await expect.element(note).toHaveValue('h');

  await userEvent.tab();
  await expect.element(applyButton).toHaveFocus();
  await userEvent.keyboard('{Enter}');

  expect(onApply).toHaveBeenCalledOnce();
  expect(onChange).not.toHaveBeenCalled();
  await expect.element(list).not.toBeInTheDocument();
  await expect.element(trigger).toHaveFocus();
});

test('Escape closes the menu from your own controls too', async () => {
  await render(<Filter />);
  await trigger.click();
  await note.click();
  await expect.element(note).toHaveFocus();

  await userEvent.keyboard('{Escape}');

  await expect.element(list).not.toBeInTheDocument();
  await expect.element(trigger).toHaveFocus();
});

test('groups say where they start in the list', async () => {
  const onChange = vi.fn();
  const options = [
    { label: 'Red', options: [apple, cherry] },
    { label: 'Yellow', options: [banana, mango] },
  ];
  function Grouped() {
    const select = useSelect({ options, onChange, 'aria-label': 'Fruit' });
    return (
      <div {...select.rootProps}>
        <button {...select.triggerProps} />
        {select.isOpen && (
          <div {...select.menuProps}>
            <input {...select.searchProps} aria-label="Search" />
            <div {...select.listProps} aria-label="Fruits">
              {select.groups.map((group) =>
                group.options.map((fruit, index) => (
                  <p key={fruit.value} {...select.getOptionProps(group.start + index)}>
                    {fruit.label}
                  </p>
                )),
              )}
            </div>
          </div>
        )}
      </div>
    );
  }
  await render(<Grouped />);
  await trigger.click();

  await userEvent.keyboard('{End}');
  await expect.poll(activeOption).toBe('Mango');
  await option('Banana').click();

  expect(onChange).toHaveBeenCalledExactlyOnceWith(banana);
});

test('your own list may be missing while there is nothing to list', async () => {
  const onLoadMore = vi.fn();
  function Lazy() {
    const select = useSelect({ options: [], isMoreAvailable: true, onLoadMore, 'aria-label': 'Fruit' });
    return (
      <div {...select.rootProps}>
        <button {...select.triggerProps} />
        {select.isOpen && (
          <div {...select.menuProps}>{select.options.length > 0 ? <ul {...select.listProps} /> : 'Hold on'}</div>
        )}
      </div>
    );
  }
  await render(<Lazy />);

  await trigger.click();

  await expect.element(page.getByText('Hold on')).toBeVisible();
  expect(onLoadMore).toHaveBeenCalledOnce();
});
