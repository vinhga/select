import { type ChangeEvent, type FocusEvent, type KeyboardEvent, type MouseEvent, type RefObject } from 'react';
import type { UseSelectProps } from './types.js';
/** Fits whatever element you put it on, with the types of React 18 as well as those of React 19. */
type AnyRef = RefObject<any>;
/** Everything a select does, without the markup: spread the returned props on your own elements. */
export declare function useSelect<Option>(props: UseSelectProps<Option>): {
    readonly isOpen: boolean;
    readonly isSearchable: boolean;
    readonly searchText: string;
    readonly selected: readonly Option[];
    readonly isSelected: (option: Option) => boolean;
    /** The options in the menu, in order. */
    readonly options: Option[];
    /**
     * The same options by group. `start` is the place of its first one in `options`.
     * A group without a label holds an option that is in no group.
     */
    readonly groups: {
        label: import("react").ReactNode;
        options: Option[];
        start: number;
    }[];
    readonly canRemove: boolean;
    readonly canClear: boolean;
    /** Whether to show the row that creates an option out of the search. */
    readonly canCreate: boolean;
    /** What to say below the options, if anything. */
    readonly status: "empty" | "error" | "loading" | null;
    readonly getOptionLabel: (option: Option) => string;
    readonly getOptionId: (option: Option) => string | number;
    readonly close: () => void;
    readonly rootProps: {
        readonly ref: AnyRef;
        readonly 'data-open': true | undefined;
        readonly onKeyDown: (event: KeyboardEvent) => void;
        readonly onFocus: (event: FocusEvent<HTMLDivElement>) => void;
        readonly onBlur: (event: FocusEvent<HTMLDivElement>) => void;
        readonly onMouseDown: (event: MouseEvent) => void;
    };
    readonly triggerProps: {
        readonly "aria-describedby"?: string | undefined;
        readonly "aria-errormessage"?: string | undefined;
        readonly "aria-invalid"?: boolean | "false" | "true" | "grammar" | "spelling" | undefined;
        readonly "aria-label"?: string | undefined;
        readonly "aria-labelledby"?: string | undefined;
        readonly id?: string | undefined;
        readonly form?: string | undefined;
        readonly tabIndex: number;
        readonly ref: AnyRef;
        readonly type: 'button';
        readonly role: 'combobox';
        readonly disabled: boolean;
        readonly autoFocus: boolean | undefined;
        readonly 'aria-required': boolean | undefined;
        readonly 'aria-haspopup': 'listbox';
        readonly 'aria-expanded': boolean;
        readonly 'aria-controls': string | undefined;
        readonly 'aria-activedescendant': string | undefined;
        readonly 'aria-description': string | undefined;
        readonly onClick: () => void;
    } | {
        readonly "aria-describedby"?: string | undefined;
        readonly "aria-errormessage"?: string | undefined;
        readonly "aria-invalid"?: boolean | "false" | "true" | "grammar" | "spelling" | undefined;
        readonly "aria-label"?: string | undefined;
        readonly "aria-labelledby"?: string | undefined;
        readonly id?: string | undefined;
        readonly form?: string | undefined;
        readonly tabIndex: number;
        readonly ref: AnyRef;
        readonly type: 'button';
        readonly role: 'combobox';
        readonly disabled: boolean;
        readonly autoFocus: boolean | undefined;
        readonly 'aria-required': boolean | undefined;
        readonly 'aria-haspopup': 'listbox';
        readonly 'aria-expanded': boolean;
        readonly 'aria-controls': string | undefined;
        readonly 'aria-activedescendant': string | undefined;
        readonly 'aria-description': string | undefined;
        readonly onClick: () => void;
    };
    readonly getRemoveProps: (option: Option) => {
        type: 'button';
        tabIndex: number;
        onClick: () => void;
    };
    readonly clearProps: {
        readonly type: 'button';
        readonly tabIndex: -1;
        readonly onClick: () => void;
    };
    readonly menuProps: {
        readonly ref: AnyRef;
        readonly popover: 'manual';
        readonly style: {
            readonly position: 'absolute';
            readonly flexDirection: 'column';
            readonly boxSizing: 'border-box';
            readonly maxHeight: number;
            readonly margin: 'var(--vselect-gap, 4px) 0';
        };
    };
    readonly searchProps: {
        readonly ref: AnyRef;
        readonly role: 'combobox';
        readonly autoComplete: 'off';
        readonly autoCorrect: 'off';
        readonly spellCheck: false;
        readonly 'aria-autocomplete': 'list';
        readonly 'aria-expanded': true;
        readonly 'aria-controls': string;
        readonly 'aria-activedescendant': string | undefined;
        readonly value: string;
        readonly onChange: (event: ChangeEvent<HTMLInputElement>) => void;
    };
    readonly listProps: {
        readonly ref: AnyRef;
        readonly id: string;
        readonly role: 'listbox';
        readonly tabIndex: -1;
        readonly 'aria-multiselectable': true | undefined;
        readonly 'aria-busy': true | undefined;
        readonly onScroll: () => void;
        readonly style: {
            readonly overflowY: 'auto';
            readonly overflowAnchor: 'none';
        };
    };
    /** For the option with that index in `options`. */
    readonly getOptionProps: (index: number) => {
        id: string;
        role: string;
        'data-active': true | undefined;
        onMouseMove: ({ movementX, movementY }: MouseEvent) => void;
        onClick: () => void;
        'aria-selected': boolean;
        'aria-disabled': true | undefined;
    };
    readonly createProps: {
        readonly id: string;
        readonly role: string;
        readonly 'data-active': true | undefined;
        readonly onMouseMove: ({ movementX, movementY }: MouseEvent) => void;
        readonly onClick: () => void;
        readonly 'aria-selected': false;
    };
    readonly statusProps: {
        readonly role: 'status';
    };
};
export {};
