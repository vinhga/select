import { useEffect, useId, useRef, } from 'react';
import { idOf, isMarkedDisabled, labelOf, toGroup } from './options.js';
import { includesText } from './text.js';
import { useActiveOption } from './useActiveOption.js';
import { useControlled } from './useControlled.js';
import { useLoadMore } from './useLoadMore.js';
import { useMenuPlacement } from './useMenuPlacement.js';
import { useSelection } from './useSelection.js';
const isCharacter = ({ key, ctrlKey, metaKey, altKey }) => key.length === 1 && !ctrlKey && !metaKey && !altKey;
/** Everything a select does, without the markup: spread the returned props on your own elements. */
export function useSelect(props) {
    const { options: entries = [], getOptionLabel = labelOf, getOptionId = idOf, getOptionDisabled = isMarkedDisabled, isMulti = false, value: _value, defaultValue: _defaultValue, onChange: _onChange, isSelectedOptionHidden = false, isSearchable = true, searchMode = 'list', matchSearch = (option, text) => text === '' || includesText(getOptionLabel(option), text), searchText: controlledSearchText, onSearch, onCreateOption, isLoading = false, isMoreAvailable = false, onLoadMore, loadError, isClearable = isMulti, isDisabled = false, isAutoFocused, isRequired, onFocus, onBlur, isOpen: controlledOpen, isOpenByDefault = false, onOpenChange, isMenuClosedOnSelect = !isMulti, maxMenuHeight = 300, ...triggerAttributes } = props;
    const listId = useId();
    const optionId = (index) => `${listId}-${index}`;
    const rootRef = useRef(null);
    const triggerRef = useRef(null);
    const menuRef = useRef(null);
    const searchRef = useRef(null);
    const listRef = useRef(null);
    const wasOpen = useRef(false);
    const hasFocus = useRef(false);
    /** Whether the last thing done here was with the keyboard. A focus ring is only of use then. */
    const isByKeyboard = useRef(false);
    const [requestedOpen, setIsOpen] = useControlled(controlledOpen, isOpenByDefault);
    const isOpen = requestedOpen && !isDisabled;
    const [searchText, setSearchText] = useControlled(controlledSearchText, '');
    const { selected, isSelected, pick, remove, clear, reset } = useSelection(props, getOptionId);
    const isShown = (option) => (searchMode === 'api' || matchSearch(option, searchText)) && !(isSelectedOptionHidden && isSelected(option));
    const isBlocked = (option) => !isSelected(option) && getOptionDisabled(option, selected);
    const allGroups = entries.map(toGroup);
    const allOptions = allGroups.flatMap((group) => group.options);
    let count = 0;
    const groups = allGroups
        .map(({ label, options }) => ({ label, options: options.filter(isShown) }))
        .filter(({ options }) => options.length > 0)
        .map((group) => {
        const start = count;
        count += group.options.length;
        return { ...group, start };
    });
    const options = groups.flatMap((group) => group.options);
    const typedLabel = searchText.trim();
    const isTaken = (option) => getOptionLabel(option).toLowerCase() === typedLabel.toLowerCase();
    const canCreate = onCreateOption !== undefined && typedLabel !== '' && !isLoading && ![...allOptions, ...selected].some(isTaken);
    // The row that creates an option comes right after the options.
    const createIndex = options.length;
    const isEnabled = (index) => index === createIndex || !isBlocked(options[index]);
    const { activeIndex, setActiveIndex, getKeyTarget, isTypingOn, getTypingTarget } = useActiveOption({
        count: options.length + (canCreate ? 1 : 0),
        isEnabled,
        getLabel: (index) => (index === createIndex ? typedLabel : getOptionLabel(options[index])),
        selectedIndex: options.findIndex(isSelected),
        isOpen,
    });
    const activeId = isOpen && activeIndex >= 0 ? optionId(activeIndex) : undefined;
    // Without being told, browsers show the ring of whatever a script gives the focus to.
    const focusTrigger = (options) => triggerRef.current?.focus({ focusVisible: isByKeyboard.current, ...options });
    const focus = () => (searchRef.current ? searchRef.current.focus() : focusTrigger());
    const search = (text) => {
        setSearchText(text);
        onSearch?.(text);
        setActiveIndex(0);
        if (listRef.current)
            listRef.current.scrollTop = 0;
    };
    const open = () => {
        setIsOpen(true);
        onOpenChange?.(true);
    };
    const close = () => {
        setIsOpen(false);
        onOpenChange?.(false);
    };
    const create = () => {
        onCreateOption?.(typedLabel);
        if (isMenuClosedOnSelect)
            close();
        else
            search('');
    };
    const pickAt = (index) => {
        if (canCreate && index === createIndex)
            return create();
        const option = options[index];
        if (option === undefined || isBlocked(option))
            return;
        pick(option);
        setActiveIndex(index);
        if (isMenuClosedOnSelect)
            close();
        // The search stays, to pick more from it, and typing starts the next one.
        else
            searchRef.current?.select();
    };
    // jsdom has no scrollIntoView, and apps are tested in it.
    const scrollTo = (index) => listRef.current?.querySelector(`[id="${optionId(index)}"]`)?.scrollIntoView?.({ block: 'nearest' });
    const moveTo = (index) => {
        if (index < 0)
            return;
        setActiveIndex(index);
        scrollTo(index);
    };
    const onKeyDown = (event) => {
        isByKeyboard.current = true;
        // 229: the key belongs to an input method that is composing.
        if (event.keyCode === 229)
            return;
        if (isOpen && event.key === 'Escape') {
            event.stopPropagation();
            event.preventDefault();
            close();
            return;
        }
        // Any other control inside the select has its own use for the keys.
        if (event.target !== triggerRef.current && event.target !== searchRef.current)
            return;
        if (event.key === 'Backspace' && searchText === '') {
            // Some browsers would go back a page.
            event.preventDefault();
            const last = selected.at(-1);
            // Holding the key to empty the search must not go on to what is selected.
            if (last !== undefined && !event.repeat && (isMulti || isClearable))
                remove(last);
            return;
        }
        const isPress = event.key === 'Enter' || (event.key === ' ' && event.target === triggerRef.current);
        if (isPress && event.repeat) {
            // Holding the key that opened the menu must not pick as well, nor open it again after a pick.
            event.preventDefault();
            return;
        }
        if (!isOpen) {
            if (isPress || event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                open();
            }
            else if (isCharacter(event)) {
                // With a search box the character lands there, since it takes the focus as the menu opens.
                open();
                if (!isSearchable)
                    moveTo(getTypingTarget(event.key));
            }
            return;
        }
        const input = searchRef.current;
        if (input && event.target === input && searchText !== '' && (event.key === 'Home' || event.key === 'End')) {
            // On macOS these keys can scroll the page instead of moving the caret.
            if (!event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey && input.selectionStart !== null) {
                event.preventDefault();
                const position = event.key === 'Home' ? 0 : input.value.length;
                input.setSelectionRange(position, position);
            }
            return;
        }
        const target = getKeyTarget(event.key);
        // In the middle of typing a space is a letter too, as in "New York".
        const isLetter = isCharacter(event) && (event.key !== ' ' || isTypingOn());
        if (target !== undefined) {
            event.preventDefault();
            moveTo(target);
        }
        else if (!isSearchable && isLetter) {
            event.preventDefault();
            moveTo(getTypingTarget(event.key));
        }
        else if (isPress) {
            event.preventDefault();
            pickAt(activeIndex);
        }
    };
    useMenuPlacement({ isOpen, rootRef, menuRef, listRef, maxHeight: maxMenuHeight });
    const onScroll = useLoadMore({
        isOpen,
        listRef,
        count: allOptions.length,
        searchText,
        canLoad: isMoreAvailable && !isLoading,
        hasFailed: Boolean(loadError),
        onLoadMore,
    });
    useEffect(() => {
        if (requestedOpen && isDisabled)
            close();
    }, [requestedOpen, isDisabled]);
    // The first enabled result may be below a long run of disabled ones, or arrive later.
    const hasActiveOption = activeIndex >= 0;
    useEffect(() => {
        if (isOpen && hasActiveOption)
            scrollTo(activeIndex);
    }, [isOpen, searchText, hasActiveOption]);
    // Not in open() and close(), since a parent can do the same without them.
    useEffect(() => {
        if (isOpen) {
            focus();
        }
        else if (wasOpen.current) {
            // The focus went with the search box. The page may be scrolled elsewhere by now, and stays there.
            if (hasFocus.current && !rootRef.current?.contains(document.activeElement)) {
                focusTrigger({ preventScroll: true });
            }
            if (searchText !== '')
                search('');
            setActiveIndex(null);
        }
        wasOpen.current = isOpen;
    }, [isOpen]);
    // Most presses outside take the focus away, and that closes the menu. On iOS the focus often stays.
    useEffect(() => {
        if (!isOpen)
            return;
        const onPointerDown = (event) => {
            if (!event.composedPath().includes(rootRef.current))
                close();
        };
        document.addEventListener('pointerdown', onPointerDown);
        return () => document.removeEventListener('pointerdown', onPointerDown);
    });
    // Like a native field. React 19 also resets a form once its action is done.
    useEffect(() => {
        const form = triggerRef.current?.form;
        form?.addEventListener('reset', reset);
        return () => form?.removeEventListener('reset', reset);
    });
    // Like a native field, a <label> only gives it the focus. Browsers click a button instead, and that
    // would open the menu again that the same press has just closed.
    useEffect(() => {
        const labels = [...(triggerRef.current?.labels ?? [])];
        const onLabelClick = (event) => {
            const target = event.target;
            // Links and fields in the label do need the click.
            if (target.closest('a, button, input, select, textarea, label') !== event.currentTarget)
                return;
            event.preventDefault();
            if (rootRef.current?.contains(target))
                return;
            isByKeyboard.current = false;
            focusTrigger();
        };
        labels.forEach((label) => label.addEventListener('click', onLabelClick));
        return () => labels.forEach((label) => label.removeEventListener('click', onLabelClick));
    });
    const getRowProps = (index) => ({
        id: optionId(index),
        role: 'option',
        'data-active': index === activeIndex || undefined,
        onMouseMove: ({ movementX, movementY }) => {
            // Safari also sends this when the list scrolls under a mouse at rest.
            const hasMoved = movementX !== 0 || movementY !== 0;
            if (hasMoved && index !== activeIndex && isEnabled(index))
                setActiveIndex(index);
        },
        onClick: () => pickAt(index),
    });
    const emptyStatus = isLoading || isMoreAvailable ? 'loading' : 'empty';
    return {
        isOpen,
        isSearchable,
        searchText,
        selected,
        isSelected,
        /** The options in the menu, in order. */
        options,
        /**
         * The same options by group. `start` is the place of its first one in `options`.
         * A group without a label holds an option that is in no group.
         */
        groups,
        canRemove: isMulti && !isDisabled,
        canClear: isClearable && !isDisabled && selected.length > 0,
        /** Whether to show the row that creates an option out of the search. */
        canCreate,
        /** What to say below the options, if anything. */
        status: loadError ? 'error' : options.length === 0 && !canCreate ? emptyStatus : null,
        getOptionLabel,
        getOptionId,
        close,
        rootProps: {
            ref: rootRef,
            'data-open': isOpen || undefined,
            onKeyDown,
            onFocus: (event) => {
                if (!hasFocus.current)
                    onFocus?.(event);
                hasFocus.current = true;
            },
            onBlur: (event) => {
                // When the whole window loses the focus the menu stays, so that it can be inspected in the dev tools.
                const isWindowBlur = document.activeElement === event.target;
                if (isWindowBlur || event.currentTarget.contains(event.relatedTarget))
                    return;
                hasFocus.current = false;
                if (isOpen)
                    close();
                onBlur?.(event);
            },
            // The mouse leaves the focus in the search box or on the trigger, unless it goes to a field outside the list.
            onMouseDown: (event) => {
                isByKeyboard.current = false;
                const target = event.target;
                const isField = target.matches('input, textarea, select') && !listRef.current?.contains(target);
                if (!isField)
                    event.preventDefault();
            },
        },
        triggerProps: {
            ...triggerAttributes,
            // Shift+Tab can reach controls above the search, then leave without stopping on the trigger.
            tabIndex: isOpen && isSearchable ? -1 : (triggerAttributes.tabIndex ?? 0),
            ref: triggerRef,
            type: 'button',
            role: 'combobox',
            disabled: isDisabled,
            autoFocus: isAutoFocused,
            'aria-required': isRequired,
            'aria-haspopup': 'listbox',
            'aria-expanded': isOpen,
            'aria-controls': isOpen ? listId : undefined,
            'aria-activedescendant': isSearchable ? undefined : activeId,
            // The tags are outside the trigger, so it has to say what is selected.
            'aria-description': (isMulti && selected.map(getOptionLabel).join(', ')) || undefined,
            onClick: isOpen ? close : open,
        },
        // Not a stop for the Tab key: Backspace and the menu do the same.
        getRemoveProps: (option) => ({
            type: 'button',
            tabIndex: -1,
            onClick: () => {
                remove(option);
                focus();
            },
        }),
        clearProps: {
            type: 'button',
            tabIndex: -1,
            onClick: () => {
                clear();
                focus();
            },
        },
        menuProps: {
            ref: menuRef,
            popover: 'manual',
            style: {
                position: 'absolute',
                flexDirection: 'column',
                boxSizing: 'border-box',
                maxHeight: maxMenuHeight,
                margin: 'var(--vselect-gap, 4px) 0',
            },
        },
        searchProps: {
            ref: searchRef,
            role: 'combobox',
            autoComplete: 'off',
            autoCorrect: 'off',
            spellCheck: false,
            'aria-autocomplete': 'list',
            'aria-expanded': true,
            'aria-controls': listId,
            'aria-activedescendant': activeId,
            value: searchText,
            onChange: (event) => search(event.target.value),
        },
        listProps: {
            ref: listRef,
            id: listId,
            role: 'listbox',
            tabIndex: -1,
            'aria-multiselectable': isMulti || undefined,
            'aria-busy': isLoading || undefined,
            onScroll,
            // Anchored, the list would stick to its end as options are added there, and load them all.
            style: { overflowY: 'auto', overflowAnchor: 'none' },
        },
        /** For the option with that index in `options`. */
        getOptionProps: (index) => ({
            ...getRowProps(index),
            'aria-selected': isSelected(options[index]),
            'aria-disabled': isBlocked(options[index]) || undefined,
        }),
        createProps: { ...getRowProps(createIndex), 'aria-selected': false },
        statusProps: { role: 'status' },
    };
}
