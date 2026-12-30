import { useState } from 'react';
import { expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Select } from '../src/index.js';
import { activeOption, list, option, optionNames, trigger } from './helpers.js';

const pageOf = (size: number, from: number) =>
  Array.from({ length: size }, (_, index) => ({ value: from + index, label: `No. ${from + index}` }));

interface PagedProps {
  /** How many options each request brings. */
  size: number;
  total: number;
  start?: number;
  fails?: boolean;
  /** Leaves out loadError, as a parent that only logs the failure. */
  isSilent?: boolean;
  delay?: number;
  onAsk?: () => void;
}

/** A parent that loads the next options when it is asked to, as an app would. */
function Paged({ size, total, start = 0, fails = false, isSilent = false, delay = 20, onAsk }: PagedProps) {
  const [options, setOptions] = useState(() => pageOf(start, 0));
  const [isLoading, setIsLoading] = useState(false);
  const loadMore = async () => {
    onAsk?.();
    setIsLoading(true);
    await wait(delay);
    if (!fails) setOptions((loaded) => [...loaded, ...pageOf(size, loaded.length)]);
    setIsLoading(false);
  };
  return (
    <Select
      aria-label="Fruit"
      options={options}
      isMoreAvailable={options.length < total}
      isLoading={isLoading}
      loadError={fails && !isSilent && !isLoading}
      onLoadMore={loadMore}
    />
  );
}

const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

const scrollToEnd = () => {
  const element = list.element();
  element.scrollTop = element.scrollHeight;
};

test('asks for more when the end of the list comes into view', async () => {
  const onAsk = vi.fn();
  await render(<Paged start={20} size={20} total={60} onAsk={onAsk} />);
  await trigger.click();
  await wait(50);
  expect(onAsk).not.toHaveBeenCalled();

  scrollToEnd();
  await expect.poll(optionNames).toHaveLength(40);
  await wait(50);
  expect(onAsk).toHaveBeenCalledOnce();

  scrollToEnd();
  await expect.poll(optionNames).toHaveLength(60);
  scrollToEnd();
  await wait(50);
  expect(onAsk).toHaveBeenCalledTimes(2);
});

test('loads the first options when it opens', async () => {
  const onAsk = vi.fn();
  await render(<Paged size={20} total={20} delay={300} onAsk={onAsk} />);
  await wait(50);
  expect(onAsk).not.toHaveBeenCalled();

  await trigger.click();

  await expect.element(page.getByRole('status')).toHaveTextContent('Loading…');
  await expect.poll(optionNames).toHaveLength(20);
  await expect.element(page.getByRole('status')).toHaveTextContent('');
  expect(onAsk).toHaveBeenCalledOnce();
});

test('goes on until the list is full, since a short list cannot scroll', async () => {
  const onAsk = vi.fn();
  await render(<Paged size={3} total={100} onAsk={onAsk} />);

  await trigger.click();

  const isFull = () => list.element().scrollHeight - list.element().clientHeight > 100;
  await expect.poll(() => isFull() && !list.element().hasAttribute('aria-busy')).toBe(true);
  const { length } = optionNames();
  await wait(100);
  expect(optionNames()).toHaveLength(length);
  expect(length).toBeLessThan(30);
});

test('a request that fails is only repeated when the user comes back to the end', async () => {
  const onAsk = vi.fn();
  await render(<Paged start={20} size={20} total={60} fails onAsk={onAsk} />);
  await trigger.click();
  scrollToEnd();
  await wait(150);
  expect(onAsk).toHaveBeenCalledOnce();

  list.element().scrollTop = 0;
  await wait(50);
  scrollToEnd();
  await expect.poll(() => onAsk.mock.calls.length).toBe(2);
});

test('a request that fails without a word is not repeated forever', async () => {
  const onAsk = vi.fn();
  await render(<Paged size={20} total={60} fails isSilent delay={1} onAsk={onAsk} />);

  await trigger.click();
  await wait(500);

  expect(onAsk.mock.calls.length).toBeLessThanOrEqual(10);
});

test('opening the menu again repeats a first request that failed', async () => {
  const onAsk = vi.fn();
  await render(<Paged size={20} total={60} fails onAsk={onAsk} />);
  await trigger.click();
  await expect.element(page.getByRole('status')).toHaveTextContent('Could not load the options');
  await wait(100);
  expect(onAsk).toHaveBeenCalledOnce();

  await userEvent.keyboard('{Escape}{ArrowDown}');

  await expect.poll(() => onAsk.mock.calls.length).toBe(2);
});

test('marks the list as busy while more options are on their way', async () => {
  await render(<Paged start={20} size={20} total={40} delay={300} />);
  await trigger.click();
  await expect.element(list).not.toHaveAttribute('aria-busy');

  scrollToEnd();

  await expect.element(list).toHaveAttribute('aria-busy', 'true');
  await expect.element(list).not.toHaveAttribute('aria-busy');
});

test('loading more keeps the scroll position and the active option', async () => {
  await render(<Paged start={20} size={20} total={60} />);
  await trigger.click();

  await userEvent.keyboard('{End}');
  await expect.poll(optionNames).toHaveLength(40);
  expect(activeOption()).toBe('No. 19');
  await expect.element(option('No. 19')).toBeInViewport();

  await userEvent.keyboard('{ArrowDown}');
  await expect.poll(activeOption).toBe('No. 20');
});

test('a search among the loaded options goes on loading until it finds enough', async () => {
  await render(<Paged start={20} size={20} total={100} />);
  await trigger.click();

  await userEvent.keyboard('No. 77');

  await expect.poll(optionNames).toEqual(['No. 77']);
});
