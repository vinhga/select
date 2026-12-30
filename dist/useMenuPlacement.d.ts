import { type RefObject } from 'react';
interface Config {
    isOpen: boolean;
    rootRef: RefObject<HTMLElement | null>;
    menuRef: RefObject<HTMLElement | null>;
    listRef: RefObject<HTMLElement | null>;
    maxHeight: number;
}
/** Shows the menu above everything else on the page and keeps it next to the control. */
export declare function useMenuPlacement({ isOpen, rootRef, menuRef, listRef, maxHeight }: Config): void;
export {};
