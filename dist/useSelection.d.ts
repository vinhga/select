import type { ValueProps } from './types.js';
/** The selected options and the ways to change them. */
export declare function useSelection<Option>(props: ValueProps<Option>, getOptionId: (option: Option) => string | number): {
    selected: readonly Option[];
    isSelected: (option: Option) => boolean;
    pick: (option: Option) => void;
    remove: (option: Option) => void;
    clear: () => void;
    reset: () => void;
};
