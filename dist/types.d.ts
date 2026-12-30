import type { ComponentPropsWithoutRef, CSSProperties, FocusEvent, ReactNode } from 'react';
type TriggerAttributes = Pick<ComponentPropsWithoutRef<'button'>, 'id' | 'form' | 'tabIndex' | 'aria-label' | 'aria-labelledby' | 'aria-describedby' | 'aria-invalid' | 'aria-errormessage'>;
export interface OptionGroup<Option> {
    label: ReactNode;
    options: readonly Option[];
}
interface SingleValue<Option> {
    isMulti?: false;
    value?: Option | null;
    defaultValue?: Option | null;
    onChange?: (value: NoInfer<Option> | null) => void;
}
interface MultiValue<Option> {
    isMulti: true;
    value?: readonly Option[] | null;
    defaultValue?: readonly Option[] | null;
    onChange?: (value: NoInfer<Option>[]) => void;
}
/** The value is the option itself, not its id: the selected option need not be among the loaded ones. */
export type ValueProps<Option> = SingleValue<Option> | MultiValue<Option>;
interface BehaviorProps<Option> extends TriggerAttributes {
    /** `undefined` while they are still on their way. */
    options: readonly (Option | OptionGroup<Option>)[] | undefined;
    /** `option.label` by default, or the option itself if it is a string or a number. */
    getOptionLabel?: (option: Option) => string;
    /** What tells one option from another, and what a form sends. `option.value` by default, or the option itself. */
    getOptionId?: (option: Option) => string | number;
    /** `option.isDisabled` by default. An option that is already selected can always be taken out. */
    getOptionDisabled?: (option: Option, selected: readonly Option[]) => boolean;
    /** Leaves the selected options out of the menu. */
    isSelectedOptionHidden?: boolean;
    /** The search box in the menu. On by default. */
    isSearchable?: boolean;
    /**
     * Where the search happens. `'list'`, the default, looks through the options that are there.
     * With `'api'` the menu shows the options as they are, and you get them with the text of `onSearch`.
     */
    searchMode?: 'list' | 'api';
    /** Whether an option matches the search in the list. By default its label has to contain the text. */
    matchSearch?: (option: Option, searchText: string) => boolean;
    /** The search text, if you want to keep it yourself. */
    searchText?: string;
    /** The search text has changed. It is empty again once the menu is closed. */
    onSearch?: (searchText: string) => void;
    /** Offers to create an option out of the search when there is none with that label. Not while it is `undefined`. */
    onCreateOption?: ((label: string) => void) | undefined;
    /** More options are on their way. */
    isLoading?: boolean;
    /** There are options that are not loaded yet. */
    isMoreAvailable?: boolean;
    /** Load the next options: the end of the list came into view, or the list is empty or too short to scroll. */
    onLoadMore?: () => void;
    /**
     * What went wrong with the last request, if anything did. When you leave it out, a request that failed
     * looks like an empty page, and is repeated up to 10 times.
     */
    loadError?: unknown;
    /** A button that empties the select. On by default with `isMulti`. */
    isClearable?: boolean;
    isDisabled?: boolean;
    /** Focus the trigger on mount. */
    isAutoFocused?: boolean;
    /** The form around the select cannot be sent while nothing is selected. */
    isRequired?: boolean;
    /** The focus came into the select, or left it. Moving around inside it does not count. */
    onFocus?: (event: FocusEvent<HTMLDivElement>) => void;
    onBlur?: (event: FocusEvent<HTMLDivElement>) => void;
    /** Whether the menu is open, if you want to decide that yourself. */
    isOpen?: boolean;
    /** Open the menu on mount when the select controls its own open state. */
    isOpenByDefault?: boolean;
    /** Requests a change to the open state. */
    onOpenChange?: (isOpen: boolean) => void;
    /** Closes the menu once an option is picked. On by default, except with `isMulti`. */
    isMenuClosedOnSelect?: boolean;
    /** In pixels, 300 by default. The menu is lower when the window has no room for that. */
    maxMenuHeight?: number;
}
export type UseSelectProps<Option> = BehaviorProps<Option> & ValueProps<Option>;
/** Your own class for each part. The part has the class `vselect-<name>` as well. */
export type SelectClassNames = Partial<Record<'trigger' | 'tag' | 'more' | 'remove' | 'clear' | 'menu' | 'search' | 'list' | 'group' | 'heading' | 'option' | 'create' | 'status', string>>;
/** Anything React can show. `null` leaves an icon out, except for the two that are buttons: clear and remove. */
export type SelectIcons = Partial<Record<'arrow' | 'clear' | 'remove' | 'check' | 'loading' | 'search', ReactNode>>;
export interface SelectMessages {
    loading: ReactNode;
    empty: ReactNode;
    error: ReactNode;
    /** The row that creates an option. */
    create: (label: string) => ReactNode;
    /** The tags that `maxTags` leaves out. */
    more: (count: number) => ReactNode;
    /** The placeholder of the search box, and its name for screen readers. */
    search: string;
    /** The rest is only for screen readers. */
    list: string;
    clear: string;
    remove: (label: string) => string;
}
interface LookProps<Option> {
    /** The name that the value has in the form around the select. */
    name?: string;
    placeholder?: ReactNode;
    className?: string;
    /** Takes the CSS variables as well. */
    style?: CSSProperties | (CSSProperties & {
        [variable: `--${string}`]: string | number;
    });
    classNames?: SelectClassNames;
    /** Your own icons, in the place of those that the stylesheet draws. */
    icons?: SelectIcons;
    /** The magnifier in the search box. On by default. */
    isSearchIconVisible?: boolean;
    /** What an option looks like in the menu. Its label by default. */
    renderOption?: (option: Option, state: {
        isSelected: boolean;
        searchText: string;
    }) => ReactNode;
    /** What the selected option looks like in the control, or each one in its tag. Its label by default. */
    renderValue?: (option: Option) => ReactNode;
    /** With `isMulti`: how many tags to show at most. The rest is counted, as in "+3". */
    maxTags?: number;
    /** Something of yours in the menu, above the search box. */
    menuHeader?: ReactNode;
    /** Something of yours at the end of the menu. */
    menuFooter?: ReactNode;
    /** The texts, in English by default. Give only those you want to change. */
    messages?: Partial<SelectMessages>;
}
export type SelectProps<Option> = UseSelectProps<Option> & LookProps<Option>;
export {};
