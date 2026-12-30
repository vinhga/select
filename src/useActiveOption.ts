import { useEffect, useRef, useState } from 'react';
import { startsWithText } from './text.js';

const PAGE = 10;
const TYPING_PAUSE = 500;

interface Config {
  count: number;
  isEnabled: (index: number) => boolean;
  getLabel: (index: number) => string;
  /** -1 when no option in the menu is selected. */
  selectedIndex: number;
  isOpen: boolean;
}

/** The option that Enter would pick, and where the keyboard moves it. */
export function useActiveOption({ count, isEnabled, getLabel, selectedIndex, isOpen }: Config) {
  const [moved, setMoved] = useState<number | null>(null);
  const typed = useRef({ text: '', time: 0 });
  const last = count - 1;

  useEffect(() => {
    if (!isOpen) typed.current = { text: '', time: 0 };
  }, [isOpen]);

  /** The first enabled option from `index` on, going by `step`. -1 when there is none. */
  const find = (index: number, step: 1 | -1) => {
    while (index >= 0 && index <= last && !isEnabled(index)) index += step;
    return index <= last ? index : -1;
  };

  // The list can get shorter, and what is left at its end can be disabled.
  const start = Math.min(moved ?? Math.max(selectedIndex, 0), last);
  const next = find(start, 1);
  const activeIndex = next >= 0 ? next : find(start, -1);

  const getKeyTarget = (key: string) => {
    switch (key) {
      case 'ArrowDown':
        return find(activeIndex + 1, 1);
      case 'ArrowUp':
        return find(activeIndex - 1, -1);
      case 'PageDown':
        return find(Math.min(activeIndex + PAGE, last), -1);
      case 'PageUp':
        return find(Math.max(activeIndex - PAGE, 0), 1);
      case 'Home':
        return find(0, 1);
      case 'End':
        return find(last, -1);
    }
  };

  /** Whether a letter pressed now goes on with the text before it. */
  const isTypingOn = () => Date.now() - typed.current.time < TYPING_PAUSE;

  /** The option that starts with what was just typed. The same letter again goes on to the next match. */
  const getTypingTarget = (letter: string) => {
    const text = isTypingOn() ? typed.current.text + letter : letter;
    typed.current = { text, time: Date.now() };

    const isRepeated = text === letter.repeat(text.length);
    const current = isOpen ? activeIndex : selectedIndex;
    const start = isRepeated ? current + 1 : Math.max(current, 0);
    for (let offset = 0; offset < count; offset++) {
      const index = (start + offset) % count;
      if (isEnabled(index) && startsWithText(getLabel(index), isRepeated ? letter : text)) return index;
    }
    return -1;
  };

  return { activeIndex, setActiveIndex: setMoved, getKeyTarget, isTypingOn, getTypingTarget };
}
