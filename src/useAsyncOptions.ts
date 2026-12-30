import { type DependencyList, useEffect, useRef, useState } from 'react';

export type LoadOptions<Option> = (request: {
  searchText: string;
  /** Starts at 1. */
  page: number;
  /** Aborts when the answer is no longer needed. */
  signal: AbortSignal;
}) => Promise<{ options: readonly Option[]; hasMore: boolean }>;

interface Config {
  /** Starts over when one of these changes, like the country that a list of cities depends on. */
  deps?: DependencyList;
  /** How long to wait after the last key before searching, in milliseconds. 300 by default. */
  debounce?: number;
}

interface State<Option> {
  searchText: string;
  page: number;
  options: readonly Option[];
  hasMore: boolean;
  loading: boolean;
  loadError: unknown;
}

const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

const start = { page: 0, options: [], hasMore: true, loading: false, loadError: undefined };

/** Loads options page by page, as the menu asks for them. Spread the result on a select. */
export function useAsyncOptions<Option>(loadOptions: LoadOptions<Option>, { deps = [], debounce = 300 }: Config = {}) {
  const [state, setState] = useState<State<Option>>({ ...start, searchText: '' });
  const request = useRef<AbortController>(undefined);
  const { searchText, page, options, hasMore, loading, loadError } = state;

  const onSearch = (text: string) => {
    request.current?.abort();
    setState({ ...start, searchText: text });
  };

  const onLoadMore = () =>
    setState((current) => (current.loading ? current : { ...current, loading: true, loadError: undefined }));

  const load = async () => {
    const { signal } = (request.current = new AbortController());
    // Only counts while nothing else has happened: a newer search, or other `deps`.
    const finish = (next: State<Option>) => setState((current) => (current === state ? next : current));
    try {
      const isNewSearch = searchText !== '' && page === 0;
      if (isNewSearch) await wait(debounce);
      if (signal.aborted) return;

      const next = await loadOptions({ searchText, page: page + 1, signal });
      finish({ ...start, searchText, page: page + 1, options: [...options, ...next.options], hasMore: next.hasMore });
    } catch (error) {
      finish({ ...state, loading: false, loadError: error });
    }
  };

  // Not in onLoadMore: the menu has to see that it is loading, even when the answer is there at once.
  useEffect(() => {
    if (loading) load();
  }, [loading]);

  useEffect(
    () => () => {
      request.current?.abort();
      setState((current) => ({ ...start, searchText: current.searchText }));
    },
    deps,
  );

  return {
    options,
    isMoreAvailable: hasMore,
    isLoading: loading,
    loadError,
    onLoadMore,
    onSearch,
    searchMode: 'api',
  } as const;
}
