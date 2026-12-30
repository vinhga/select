interface Config {
    count: number;
    isEnabled: (index: number) => boolean;
    getLabel: (index: number) => string;
    /** -1 when no option in the menu is selected. */
    selectedIndex: number;
    isOpen: boolean;
}
/** The option that Enter would pick, and where the keyboard moves it. */
export declare function useActiveOption({ count, isEnabled, getLabel, selectedIndex, isOpen }: Config): {
    activeIndex: number;
    setActiveIndex: import("react").Dispatch<import("react").SetStateAction<number | null>>;
    getKeyTarget: (key: string) => number | undefined;
    isTypingOn: () => boolean;
    getTypingTarget: (letter: string) => number;
};
export {};
