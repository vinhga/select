import type { OptionGroup } from './types.js';
export declare const labelOf: (option: unknown) => string;
export declare const idOf: (option: unknown) => string | number;
export declare const isMarkedDisabled: (option: unknown) => boolean;
/** An option outside any group becomes a group of its own, without a label. */
export declare const toGroup: <Option>(entry: Option | OptionGroup<Option>) => OptionGroup<Option>;
