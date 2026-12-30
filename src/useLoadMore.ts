import { type RefObject, useEffect, useRef } from 'react';

/** How close to the end of the list to ask for more, in pixels. */
const THRESHOLD = 100;

/** How often to ask in a row without getting an option. The parent may be failing without saying so. */
const MAX_TRIES = 10;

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
export function useLoadMore({ isOpen, listRef, count, searchText, canLoad, hasFailed, onLoadMore }: Config) {
  const hasAsked = useRef(false);
  const tries = useRef(0);

  const check = () => {
    const list = listRef.current;
    const isNearEnd = !list || list.scrollHeight - list.scrollTop - list.clientHeight < THRESHOLD;

    if (!isNearEnd) hasAsked.current = false;
    else if (canLoad && !hasAsked.current) {
      hasAsked.current = true;
      onLoadMore?.();
    }
  };

  useEffect(() => {
    hasAsked.current = false;
    tries.current = 0;
  }, [isOpen, count, searchText]);

  // An answer can also leave the count as it was: an empty page, or a parent that starts over.
  useEffect(() => {
    if (canLoad && !hasFailed && ++tries.current < MAX_TRIES) hasAsked.current = false;
  }, [canLoad, hasFailed]);

  useEffect(() => {
    if (isOpen) check();
  });

  return check;
}
