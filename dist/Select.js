import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { forwardRef, memo, useImperativeHandle, } from 'react';
import { useSelect } from './useSelect.js';
const defaultMessages = {
    loading: 'Loading…',
    empty: 'No options',
    error: 'Could not load the options',
    create: (label) => `Create "${label}"`,
    more: (count) => `+${count}`,
    search: 'Search',
    list: 'Options',
    clear: 'Clear',
    remove: (label) => `Remove ${label}`,
};
/** Unseen, but where the control is: the browser points its message there. */
const unseen = { position: 'absolute', inset: 0, width: '100%', opacity: 0, pointerEvents: 'none' };
function SelectWithRef({ name, placeholder = 'Select…', className, style, classNames, icons = {}, isSearchIconVisible = true, renderOption, renderValue, maxTags = Infinity, menuHeader, menuFooter, messages: ownMessages, ...props }, ref) {
    const { form, isMulti, isDisabled, isRequired, isLoading } = props;
    const select = useSelect(props);
    const { selected, isSelected, searchText, getOptionLabel, getOptionId, triggerProps, listProps } = select;
    const [current] = selected;
    const messages = { ...defaultMessages, ...ownMessages };
    const formatValue = renderValue ?? getOptionLabel;
    // Like a native field: a single select without a value sends an empty one, a multi select sends nothing.
    const values = isMulti || selected.length > 0 ? selected.map(getOptionId) : [''];
    // Next to a hint, browsers ignore the aria-description that tells what is selected.
    const hintId = props['aria-describedby'];
    const selectedId = `${listProps.id}-selected`;
    const selectedText = hintId && triggerProps['aria-description'];
    useImperativeHandle(ref, () => triggerProps.ref.current, []);
    // Pressing a tag is pressing the trigger, except on something in it that can be pressed itself.
    const onTagClick = (event) => {
        if (event.target.closest('a, button, input, select, textarea'))
            return;
        // The trigger's own click goes up instead of this one. A <label> would answer this one with a second.
        event.stopPropagation();
        event.preventDefault();
        triggerProps.ref.current?.click();
    };
    const classOf = (part) => [`vselect-${part}`, classNames?.[part]].filter(Boolean).join(' ');
    /** An icon of yours, even if it is null. The stylesheet draws its own where there is none. */
    const ownIcon = (part, icon) => icon !== undefined && (_jsx("span", { "aria-hidden": "true", className: `vselect-${part}`, children: icon }));
    return (_jsxs("div", { ...select.rootProps, className: ['vselect', className].filter(Boolean).join(' '), style: style, children: [_jsx("button", { ...triggerProps, "aria-describedby": selectedText ? `${hintId} ${selectedId}` : hintId, "data-placeholder": selected.length === 0 || undefined, className: classOf('trigger'), children: current === undefined ? placeholder : !isMulti && formatValue(current) }), selectedText && (_jsx("span", { hidden: true, id: selectedId, children: selectedText })), isMulti &&
                selected.slice(0, maxTags).map((option) => (_jsxs("span", { className: classOf('tag'), onClick: onTagClick, children: [formatValue(option), select.canRemove && (_jsx("button", { ...select.getRemoveProps(option), "aria-label": messages.remove(getOptionLabel(option)), className: classOf('remove'), children: icons.remove }))] }, getOptionId(option)))), isMulti && selected.length > maxTags && (_jsx("span", { className: `${classOf('tag')} ${classOf('more')}`, onClick: onTagClick, children: messages.more(selected.length - maxTags) })), select.canClear && (_jsx("button", { ...select.clearProps, "aria-label": messages.clear, className: classOf('clear'), children: icons.clear })), ownIcon('arrow', icons.arrow), name &&
                values.map((value) => (_jsx("input", { type: "hidden", name: name, form: form, value: value, disabled: isDisabled }, value))), isRequired && !isDisabled && selected.length === 0 && (_jsx("select", { required: true, multiple: true, form: form, tabIndex: -1, "aria-hidden": "true", onFocus: ({ target }) => {
                    // Redirecting during the focus event can leave Firefox's validation popup blocking clicks.
                    queueMicrotask(() => {
                        if (document.activeElement === target)
                            triggerProps.ref.current?.focus();
                    });
                }, style: unseen })), select.isOpen && (_jsxs("div", { ...select.menuProps, className: classOf('menu'), children: [menuHeader, select.isSearchable && (_jsxs("div", { className: classOf('search'), children: [ownIcon('search-icon', isSearchIconVisible ? icons.search : null), _jsx("input", { ...select.searchProps, placeholder: messages.search, "aria-label": messages.search })] })), _jsxs("div", { ...listProps, "aria-label": messages.list, className: classOf('list'), children: [select.groups.flatMap(({ label, options, start }, position) => {
                                const rows = options.map((option, index) => (_jsxs("div", { ...select.getOptionProps(start + index), className: classOf('option'), children: [renderOption
                                            ? renderOption(option, { isSelected: isSelected(option), searchText })
                                            : getOptionLabel(option), isSelected(option) && ownIcon('check', icons.check)] }, getOptionId(option))));
                                if (label === undefined)
                                    return rows;
                                const headingId = `${listProps.id}-heading-${position}`;
                                return (_jsxs("div", { role: "group", "aria-labelledby": headingId, className: classOf('group'), children: [_jsx("div", { id: headingId, role: "presentation", className: classOf('heading'), children: label }), rows] }, headingId));
                            }), select.canCreate && (_jsx("div", { ...select.createProps, className: `${classOf('option')} ${classOf('create')}`, children: messages.create(searchText.trim()) })), isLoading && select.options.length > 0 && ownIcon('loading', icons.loading)] }), _jsx("div", { ...select.statusProps, className: classOf('status'), children: select.status && messages[select.status] }), menuFooter] }))] }));
}
// Both drop the type parameter. React 18 still needs forwardRef to accept a ref.
export const Select = memo(forwardRef(SelectWithRef));
