import { expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { type LoadOptions, Select, useAsyncOptions } from '../src/index.js';
import { list, option, optionNames, trigger } from './helpers.js';

interface City {
  value: number;
  label: string;
}

const PAGE_SIZE = 20;
const cities: City[] = Array.from({ length: 50 }, (_, index) => ({ value: index, label: `City ${index}` }));

/** An API with pages of 20 cities. */
const loadCities: LoadOptions<City> = async ({ searchText, page }) => {
  const found = cities.filter((city) => city.label.includes(searchText));
  const end = page * PAGE_SIZE;
  return { options: found.slice(end - PAGE_SIZE, end), hasMore: end < found.length };
};

interface CitySelectProps {
  load: LoadOptions<City>;
  country?: string;
  debounce?: number;
}

function CitySelect({ load, country, debounce = 50 }: CitySelectProps) {
  const options = useAsyncOptions(load, { deps: [country], debounce });
  return <Select aria-label="Fruit" {...options} />;
}

const scrollToEnd = () => {
  const element = list.element();
  element.scrollTop = element.scrollHeight;
};
const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));
const status = page.getByRole('status');

test('loads the first page when the menu opens', async () => {
  const load = vi.fn(loadCities);
  await render(<CitySelect load={load} />);
  await wait(50);
  expect(load).not.toHaveBeenCalled();

  await trigger.click();

  await expect.poll(optionNames).toHaveLength(20);
  expect(load).toHaveBeenCalledExactlyOnceWith({ searchText: '', page: 1, signal: expect.any(AbortSignal) });
});

test('loads the next pages at the end of the list until there are no more', async () => {
  const load = vi.fn(loadCities);
  await render(<CitySelect load={load} />);
  await trigger.click();
  await expect.poll(optionNames).toHaveLength(20);

  scrollToEnd();
  await expect.poll(optionNames).toHaveLength(40);
  scrollToEnd();
  await expect.poll(optionNames).toHaveLength(50);
  scrollToEnd();
  await wait(50);

  expect(load.mock.calls.map(([request]) => request.page)).toEqual([1, 2, 3]);
});

test('sends the search once the typing stops', async () => {
  const load = vi.fn(loadCities);
  await render(<CitySelect load={load} debounce={500} />);
  await trigger.click();
  await expect.poll(optionNames).toHaveLength(20);

  await userEvent.keyboard('City 4');

  await expect.poll(optionNames).toEqual(['City 4', ...Array.from({ length: 10 }, (_, index) => `City 4${index}`)]);
  expect(load.mock.calls.map(([request]) => request.searchText)).toEqual(['', 'City 4']);
});

test('shows no options from the previous search while the next ones load', async () => {
  await render(<CitySelect load={loadCities} />);
  await trigger.click();
  await expect.poll(optionNames).toHaveLength(20);

  await userEvent.keyboard('9');

  await expect.element(status).toHaveTextContent('Loading…');
  expect(optionNames()).toEqual([]);
  await expect.poll(optionNames).toEqual(['City 9', 'City 19', 'City 29', 'City 39', 'City 49']);
});

test('ignores an answer that arrives after a newer search', async () => {
  const signals: AbortSignal[] = [];
  const load: LoadOptions<City> = async (request) => {
    signals.push(request.signal);
    await wait(request.searchText === '1' ? 300 : 10);
    return loadCities(request);
  };
  await render(<CitySelect load={load} />);
  await trigger.click();
  await expect.poll(optionNames).toHaveLength(20);

  await userEvent.keyboard('1');
  await expect.poll(() => signals).toHaveLength(2);
  await userEvent.keyboard('2');
  await expect.poll(optionNames).toEqual(['City 12']);
  await wait(350);

  expect(optionNames()).toEqual(['City 12']);
  expect(signals.map((signal) => signal.aborted)).toEqual([true, true, false]);
});

test('keeps what it loaded when the menu opens again', async () => {
  const load = vi.fn(loadCities);
  await render(<CitySelect load={load} />);
  await trigger.click();
  await option('City 3').click();

  await trigger.click();

  expect(optionNames()).toHaveLength(20);
  expect(load).toHaveBeenCalledOnce();
});

test('goes back to the full list after a search, without loading it before it is needed', async () => {
  const load = vi.fn(loadCities);
  await render(<CitySelect load={load} />);
  await trigger.click();
  await userEvent.keyboard('49');
  await option('City 49').click();
  const requests = load.mock.calls.length;
  await wait(100);
  expect(load).toHaveBeenCalledTimes(requests);

  await trigger.click();

  await expect.poll(optionNames).toHaveLength(20);
});

test('says when loading failed, and tries again when the menu opens again', async () => {
  const load = vi.fn(loadCities).mockRejectedValueOnce(new Error('offline'));
  await render(<CitySelect load={load} />);

  await trigger.click();
  await expect.element(status).toHaveTextContent('Could not load the options');
  await wait(100);
  expect(load).toHaveBeenCalledOnce();

  await userEvent.keyboard('{Escape}{ArrowDown}');

  await expect.poll(optionNames).toHaveLength(20);
  await expect.element(status).toHaveTextContent('');
});

test('starts over when one of the deps changes', async () => {
  const load = vi.fn(loadCities);
  const screen = await render(<CitySelect load={load} country="vn" />);
  await trigger.click();
  await expect.poll(optionNames).toHaveLength(20);
  await userEvent.keyboard('{Escape}');

  const other: LoadOptions<City> = async () => ({ options: [{ value: 1, label: 'Tokyo' }], hasMore: false });
  await screen.rerender(<CitySelect load={other} country="jp" />);
  await trigger.click();

  await expect.poll(optionNames).toEqual(['Tokyo']);
});

test('goes on after pages without options', async () => {
  const load: LoadOptions<City> = async ({ page }) =>
    page < 4 ? { options: [], hasMore: true } : { options: cities, hasMore: false };
  await render(<CitySelect load={load} />);

  await trigger.click();

  await expect.poll(optionNames).toHaveLength(50);
});

test.for([
  ['loading', () => new Promise(() => {})],
  ['failed', () => Promise.reject(new Error('offline'))],
  ['empty', async () => ({ options: [], hasMore: false })],
] as [string, LoadOptions<City>][])('starts over in an open menu whose list is %s', async ([, load]) => {
  const screen = await render(<CitySelect load={load} country="vn" />);
  await trigger.click();
  await wait(50);

  const other: LoadOptions<City> = async () => ({ options: [{ value: 1, label: 'Tokyo' }], hasMore: false });
  await screen.rerender(<CitySelect load={other} country="jp" />);

  await expect.poll(optionNames).toEqual(['Tokyo']);
});

test('a button of your own can ask too, even while it is loading', async () => {
  let answer = () => {};
  const load = vi.fn<LoadOptions<City>>(({ page }) => {
    const options = cities.slice((page - 1) * 5, page * 5);
    return new Promise((resolve) => (answer = () => resolve({ options, hasMore: true })));
  });
  function Cities() {
    const { options, onLoadMore } = useAsyncOptions(load);
    return <button onClick={onLoadMore}>{options.length} cities</button>;
  }
  await render(<Cities />);
  const button = page.getByRole('button');

  await button.click();
  await button.click();
  answer();
  await expect.element(button).toHaveTextContent('5 cities');
  await button.click();
  answer();
  await expect.element(button).toHaveTextContent('10 cities');

  expect(load).toHaveBeenCalledTimes(2);
});

test('stops the request when it is unmounted', async () => {
  let signal: AbortSignal | undefined;
  const load: LoadOptions<City> = (request) => {
    signal = request.signal;
    return new Promise(() => {});
  };
  const screen = await render(<CitySelect load={load} />);
  await trigger.click();
  await expect.poll(() => signal?.aborted).toBe(false);

  await screen.unmount();

  expect(signal?.aborted).toBe(true);
});
