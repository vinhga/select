/** State that the parent takes over by passing `value`. */
export declare function useControlled<T>(value: T | undefined, defaultValue: T): readonly [T, import("react").Dispatch<import("react").SetStateAction<T>>];
