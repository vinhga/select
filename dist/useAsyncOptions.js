import { useEffect, useRef, useState } from 'react';
const wait = (time) => new Promise((resolve) => setTimeout(resolve, time));
const start = { page: 0, options: [], hasMore: true, loading: false, loadError: undefined };
/** Loads options page by page, as the menu asks for them. Spread the result on a select. */
export function useAsyncOptions(loadOptions, { deps = [], debounce = 300 } = {}) {
    const [state, setState] = useState({ ...start, searchText: '' });
    const request = useRef(undefined);
    const { searchText, page, options, hasMore, loading, loadError } = state;
    const onSearch = (text) => {
        request.current?.abort();
        setState({ ...start, searchText: text });
    };
    const onLoadMore = () => setState((current) => (current.loading ? current : { ...current, loading: true, loadError: undefined }));
    const load = async () => {
        const { signal } = (request.current = new AbortController());
        // Only counts while nothing else has happened: a newer search, or other `deps`.
        const finish = (next) => setState((current) => (current === state ? next : current));
        try {
            const isNewSearch = searchText !== '' && page === 0;
            if (isNewSearch)
                await wait(debounce);
            if (signal.aborted)
                return;
            const next = await loadOptions({ searchText, page: page + 1, signal });
            finish({ ...start, searchText, page: page + 1, options: [...options, ...next.options], hasMore: next.hasMore });
        }
        catch (error) {
            finish({ ...state, loading: false, loadError: error });
        }
    };
    // Not in onLoadMore: the menu has to see that it is loading, even when the answer is there at once.
    useEffect(() => {
        if (loading)
            load();
    }, [loading]);
    useEffect(() => () => {
        request.current?.abort();
        setState((current) => ({ ...start, searchText: current.searchText }));
    }, deps);
    return {
        options,
        isMoreAvailable: hasMore,
        isLoading: loading,
        loadError,
        onLoadMore,
        onSearch,
        searchMode: 'api',
    };
}
