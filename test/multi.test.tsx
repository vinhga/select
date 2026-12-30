import { expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Select } from '../src/index.js';
import { activeOption, apple, banana, cherry, fruits, list, mango, option, optionNames, search, trigger } from './helpers.js';

const remove = (name: string) => page.getByRole('button', { name: `Remove ${name}` });
const clear = page.getByRole('button', { name: 'Clear' });
const tagNames = () => page.getByRole('button', { name: /^Remove/ }).elements().map((button) => button.parentElement!.textContent);

test('picks several options and keeps the menu open', async () => {
  const onChange = vi.fn();
  await render(<Select aria-label="Fruit" options={fruits} isMulti onChange={onChange} />);

  await trigger.click();
  await option('Cherry').click();
  await option('Apple').click();

  expect(onChange.mock.calls).toEqual([[[cherry]], [[cherry, apple]]]);
  await expect.poll(tagNames).toEqual(['Cherry', 'Apple']);
  await expect.element(list).toBeVisible();
  await expect.element(search).toHaveFocus();
});

test('picking a selected option again takes it out', async () => {
  const onChange = vi.fn();
  await render(<Select aria-label="Fruit" options={fruits} isMulti defaultValue={[apple, banana]} onChange={onChange} />);

  await trigger.click();
  await option('Apple').click();

  expect(onChange).toHaveBeenCalledExactlyOnceWith([banana]);
});

test('leaves the value to the parent when it is controlled', async () => {
  const screen = await render(<Select aria-label="Fruit" options={fruits} isMulti value={[apple]} />);
  await trigger.click();
  await option('Banana').click();
  expect(tagNames()).toEqual(['Apple']);

  await screen.rerender(<Select aria-label="Fruit" options={fruits} isMulti value={null} />);
  expect(tagNames()).toEqual([]);
});

test('shows the placeholder only while it is empty', async () => {
  await render(<Select aria-label="Fruit" options={fruits} isMulti defaultValue={[apple]} placeholder="Pick some" />);
  await expect.element(trigger).toHaveTextContent('');

  await remove('Apple').click();

  await expect.element(trigger).toHaveTextContent('Pick some');
});

test('the button in a tag takes that option out and leaves the menu closed', async () => {
  const onChange = vi.fn();
  await render(<Select aria-label="Fruit" options={fruits} isMulti defaultValue={[apple, banana]} onChange={onChange} />);

  await remove('Apple').click();

  expect(onChange).toHaveBeenCalledExactlyOnceWith([banana]);
  await expect.element(trigger).toHaveFocus();
  await expect.element(list).not.toBeInTheDocument();
});

test('pressing a tag opens the menu', async () => {
  await render(<Select aria-label="Fruit" options={fruits} isMulti defaultValue={[apple]} />);

  await page.getByText('Apple').click();

  await expect.element(list).toBeVisible();
});

test('pressing a tag is a single press, also for what is around the select', async () => {
  const onOpenChange = vi.fn();
  const onClick = vi.fn();
  await render(
    <label onClick={onClick}>
      Fruit
      <Select options={fruits} isMulti defaultValue={[apple]} onOpenChange={onOpenChange} />
    </label>,
  );

  await page.getByText('Apple').click();

  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true);
  expect(onClick).toHaveBeenCalledOnce();
});

test('pressing a tag does nothing when the select is disabled', async () => {
  await render(<Select aria-label="Fruit" options={fruits} isMulti defaultValue={[apple]} isDisabled />);

  await page.getByText('Apple').click();

  await expect.element(list).not.toBeInTheDocument();
});

test('a link in a tag works', async () => {
  const onClick = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
  await render(
    <Select
      aria-label="Fruit"
      options={fruits}
      isMulti
      defaultValue={[apple]}
      renderValue={(fruit) => (
        <a href="#fruit" onClick={onClick}>
          {fruit.label}
        </a>
      )}
    />,
  );

  await page.getByRole('link', { name: 'Apple' }).click();

  expect(onClick).toHaveBeenCalledOnce();
  await expect.element(list).not.toBeInTheDocument();
});

test('clears everything at once', async () => {
  const onChange = vi.fn();
  await render(<Select aria-label="Fruit" options={fruits} isMulti defaultValue={[apple, banana]} onChange={onChange} />);

  await clear.click();

  expect(onChange).toHaveBeenCalledExactlyOnceWith([]);
});

test('has no clear button when clearable is false', async () => {
  await render(<Select aria-label="Fruit" options={fruits} isMulti defaultValue={[apple]} isClearable={false} />);

  await expect.element(clear).not.toBeInTheDocument();
});

test('Backspace takes the last one out when there is no search text', async () => {
  const onChange = vi.fn();
  await render(<Select aria-label="Fruit" options={fruits} isMulti defaultValue={fruits} onChange={onChange} isAutoFocused />);

  await userEvent.keyboard('{Backspace}');
  expect(onChange).toHaveBeenLastCalledWith([apple, banana, cherry]);

  await userEvent.keyboard('{ArrowDown}');
  await userEvent.keyboard('a{Backspace}');
  expect(onChange).toHaveBeenCalledOnce();

  await userEvent.keyboard('{Backspace}');
  expect(onChange).toHaveBeenLastCalledWith([apple, banana]);
});

test('holding Backspace to empty the search does not go on to the tags', async () => {
  const onChange = vi.fn();
  await render(<Select aria-label="Fruit" options={fruits} isMulti defaultValue={fruits} onChange={onChange} />);
  await trigger.click();

  search.element().dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', repeat: true, bubbles: true }));

  expect(onChange).not.toHaveBeenCalled();
});

test('keeps the search text and the place in the list after a pick', async () => {
  await render(<Select aria-label="Fruit" options={fruits} isMulti isAutoFocused />);

  await userEvent.keyboard('an{ArrowDown}{Enter}');

  await expect.poll(tagNames).toEqual(['Mango']);
  await expect.element(search).toHaveValue('an');
  expect(activeOption()).toBe('Mango');

  await userEvent.keyboard('{Enter}');
  await expect.poll(tagNames).toEqual([]);
  expect(activeOption()).toBe('Mango');
});

test('after a pick with Enter, typing starts another search', async () => {
  await render(<Select aria-label="Fruit" options={fruits} isMulti isAutoFocused />);

  await userEvent.keyboard('ban{Enter}che{Enter}');

  await expect.poll(tagNames).toEqual(['Banana', 'Cherry']);
});

test('maxTags shows that many tags and counts the rest', async () => {
  await render(
    <Select aria-label="Fruit" options={fruits} isMulti defaultValue={fruits} maxTags={3} classNames={{ more: 'my-more' }} />,
  );
  expect(tagNames()).toEqual(['Apple', 'Banana', 'Cherry']);
  const more = page.getByText('+1');
  await expect.element(more).toHaveClass('vselect-tag', 'vselect-more', 'my-more');

  await more.click();
  await option('Apple').click();

  await expect.poll(tagNames).toEqual(['Banana', 'Cherry', 'Mango']);
  await expect.element(more).not.toBeInTheDocument();
});

test('maxTags={0} leaves only the count, in words of yours', async () => {
  await render(
    <Select
      aria-label="Fruit"
      options={fruits}
      isMulti
      defaultValue={[apple, banana]}
      maxTags={0}
      messages={{ more: (count) => `${count} selected` }}
    />,
  );

  expect(tagNames()).toEqual([]);
  await expect.element(page.getByText('2 selected')).toBeVisible();
  await expect.element(trigger).toHaveAccessibleDescription('Apple, Banana');
});

test('isMenuClosedOnSelect closes the menu after each pick', async () => {
  await render(<Select aria-label="Fruit" options={fruits} isMulti isMenuClosedOnSelect />);

  await trigger.click();
  await option('Apple').click();

  await expect.element(list).not.toBeInTheDocument();
});

test('isSelectedOptionHidden takes the selected options out of the menu', async () => {
  await render(<Select aria-label="Fruit" options={fruits} isMulti isSelectedOptionHidden defaultValue={[banana]} />);

  await trigger.click();
  expect(optionNames()).toEqual(['Apple', 'Cherry', 'Mango']);
  await option('Apple').click();

  await expect.poll(optionNames).toEqual(['Cherry', 'Mango']);
});

test('with isSelectedOptionHidden, picking the last one goes on to the one before it', async () => {
  await render(<Select aria-label="Fruit" options={fruits} isMulti isSelectedOptionHidden isAutoFocused />);

  await userEvent.keyboard('{ArrowDown}{End}{Enter}');

  await expect.poll(activeOption).toBe('Cherry');
});

test('can stop at a number of options, which can still be taken out', async () => {
  await render(
    <Select aria-label="Fruit" options={fruits} isMulti getOptionDisabled={(_, selected) => selected.length >= 2} />,
  );
  await trigger.click();
  await option('Apple').click();
  await option('Banana').click();

  await expect.element(option('Cherry')).toHaveAttribute('aria-disabled', 'true');
  await expect.element(option('Mango')).toHaveAttribute('aria-disabled', 'true');
  await option('Banana').click();

  await expect.poll(tagNames).toEqual(['Apple']);
  await expect.element(option('Cherry')).not.toHaveAttribute('aria-disabled');
});

test('has nothing to remove or clear when it is disabled', async () => {
  await render(<Select aria-label="Fruit" options={fruits} isMulti defaultValue={[apple]} isDisabled />);

  await expect.element(page.getByText('Apple')).toBeVisible();
  await expect.element(remove('Apple')).not.toBeInTheDocument();
  await expect.element(clear).not.toBeInTheDocument();
});

test('the tags of a disabled select stand out from it, without room for a button', async () => {
  await render(<Select aria-label="Fruit" options={fruits} isMulti defaultValue={[apple]} isDisabled />);

  const tag = page.getByText('Apple').element();
  const { backgroundColor, paddingLeft, paddingRight } = getComputedStyle(tag);
  expect(backgroundColor).not.toBe(getComputedStyle(tag.parentElement!).backgroundColor);
  expect(paddingRight).toBe(paddingLeft);
});

test('tells screen readers what is selected', async () => {
  await render(<Select aria-label="Fruit" options={fruits} isMulti defaultValue={[apple, mango]} />);

  await expect.element(trigger).toHaveAccessibleDescription('Apple, Mango');
  await trigger.click();
  await expect.element(list).toHaveAttribute('aria-multiselectable', 'true');
});

test('tells screen readers what is selected next to a hint of yours', async () => {
  await render(
    <>
      <p id="hint">Two at most.</p>
      <Select aria-label="Fruit" aria-describedby="hint" options={fruits} isMulti defaultValue={[apple, mango]} />
    </>,
  );

  await expect.element(trigger).toHaveAccessibleDescription('Two at most. Apple, Mango');
});

test('the menu moves down when the tags need another line', async () => {
  await render(
    <div style={{ width: 200 }}>
      <Select aria-label="Fruit" options={fruits} isMulti />
    </div>,
  );
  await trigger.click();
  const control = trigger.element().parentElement!;
  const height = control.offsetHeight;

  for (const name of ['Apple', 'Banana', 'Cherry', 'Mango']) await option(name).click();

  await expect.poll(() => control.offsetHeight).toBeGreaterThan(height);
  const menu = list.element().parentElement!.getBoundingClientRect();
  expect(menu.top).toBeCloseTo(control.getBoundingClientRect().bottom + 4, 0);
});

test('a label around it gives it the focus instead of removing the first tag', async () => {
  const onChange = vi.fn();
  await render(
    <label>
      Fruit
      <Select options={fruits} isMulti defaultValue={[apple]} onChange={onChange} />
    </label>,
  );

  await page.getByText(/^Fruit/).click({ position: { x: 5, y: 5 } });

  await expect.element(page.getByRole('combobox')).toHaveFocus();
  expect(onChange).not.toHaveBeenCalled();
});

test('with a label around it, only the options react to a press in the menu', async () => {
  await render(
    <label>
      Fruit
      <Select options={[{ label: 'All', options: fruits }]} isMulti menuFooter={<p>Fresh every day</p>} />
    </label>,
  );
  await page.getByRole('combobox').click();

  await page.getByText('All', { exact: true }).click();
  await page.getByText('Fresh every day').click();
  await option('Apple').click();
  await userEvent.keyboard('xyz');
  await page.getByText('No options').click();

  await expect.element(search).toHaveFocus();
  await expect.poll(tagNames).toEqual(['Apple']);
});

test('at any width, tags leave no empty line below and the middle of the trigger free', async () => {
  await render(<Select aria-label="Fruit" options={fruits} isMulti defaultValue={[apple, banana, cherry]} />);
  const control = trigger.element().parentElement!;
  const lastTag = page.getByText('Cherry').element();

  for (let width = 150; width < 400; width++) {
    control.style.width = `${width}px`;
    const below = control.getBoundingClientRect().bottom - lastTag.getBoundingClientRect().bottom;
    expect(below, `at ${width}px`).toBeLessThan(10);

    // Where voice control and end-to-end tests press. A button of a tag there would take the tag out.
    const box = trigger.element().getBoundingClientRect();
    const middle = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    expect(middle, `at ${width}px`).toBe(trigger.element());
  }
});
