import { type RefObject } from 'react';
interface Config {
    isOpen: boolean;
    /** Empty when the list is left out for lack of options. */
    listRef: RefObject<HTMLElement | null>;
    /** How many options are loaded, and for which search. */
    count: number;
    searchText: string;
    /** Whether asking makes sense now: there is more, and nothing is on its way. */
    canLoad: boolean;
    /** Whether the last request failed. Asking again right away would only repeat that. */
    hasFailed: boolean;
    onLoadMore?: () => void;
}
/** Asks for more options when the end of the list comes near, or when the list is too short to scroll. */
export declare function useLoadMore({ isOpen, listRef, count, searchText, canLoad, hasFailed, onLoadMore }: Config): () => void;
export {};
