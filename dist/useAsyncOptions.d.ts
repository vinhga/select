import { type DependencyList } from 'react';
export type LoadOptions<Option> = (request: {
    searchText: string;
    /** Starts at 1. */
    page: number;
    /** Aborts when the answer is no longer needed. */
    signal: AbortSignal;
}) => Promise<{
    options: readonly Option[];
    hasMore: boolean;
}>;
interface Config {
    /** Starts over when one of these changes, like the country that a list of cities depends on. */
    deps?: DependencyList;
    /** How long to wait after the last key before searching, in milliseconds. 300 by default. */
    debounce?: number;
}
/** Loads options page by page, as the menu asks for them. Spread the result on a select. */
export declare function useAsyncOptions<Option>(loadOptions: LoadOptions<Option>, { deps, debounce }?: Config): {
    readonly options: readonly Option[];
    readonly isMoreAvailable: boolean;
    readonly isLoading: boolean;
    readonly loadError: unknown;
    readonly onLoadMore: () => void;
    readonly onSearch: (text: string) => void;
    readonly searchMode: 'api';
};
export {};
