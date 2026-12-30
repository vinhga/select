import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  memo,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useImperativeHandle,
} from 'react';
import type { SelectClassNames, SelectMessages, SelectProps } from './types.js';
import { useSelect } from './useSelect.js';

const defaultMessages: SelectMessages = {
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
const unseen: CSSProperties = { position: 'absolute', inset: 0, width: '100%', opacity: 0, pointerEvents: 'none' };

function SelectWithRef<Option>(
  {
    name,
    placeholder = 'Select…',
    className,
    style,
    classNames,
    icons = {},
    isSearchIconVisible = true,
    renderOption,
    renderValue,
    maxTags = Infinity,
    menuHeader,
    menuFooter,
    messages: ownMessages,
    ...props
  }: SelectProps<Option>,
  ref: ForwardedRef<HTMLButtonElement>,
) {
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
  const onTagClick = (event: MouseEvent) => {
    if ((event.target as Element).closest('a, button, input, select, textarea')) return;
    // The trigger's own click goes up instead of this one. A <label> would answer this one with a second.
    event.stopPropagation();
    event.preventDefault();
    triggerProps.ref.current?.click();
  };

  const classOf = (part: keyof SelectClassNames) => [`vselect-${part}`, classNames?.[part]].filter(Boolean).join(' ');

  /** An icon of yours, even if it is null. The stylesheet draws its own where there is none. */
  const ownIcon = (part: string, icon: ReactNode) =>
    icon !== undefined && (
      <span aria-hidden="true" className={`vselect-${part}`}>
        {icon}
      </span>
    );

  return (
    <div {...select.rootProps} className={['vselect', className].filter(Boolean).join(' ')} style={style}>
      {/* First, so that a <label> around the select is for the trigger and not for a button in a tag. */}
      <button
        {...triggerProps}
        aria-describedby={selectedText ? `${hintId} ${selectedId}` : hintId}
        data-placeholder={selected.length === 0 || undefined}
        className={classOf('trigger')}
      >
        {current === undefined ? placeholder : !isMulti && formatValue(current)}
      </button>
      {selectedText && (
        <span hidden id={selectedId}>
          {selectedText}
        </span>
      )}
      {isMulti &&
        selected.slice(0, maxTags).map((option) => (
          <span key={getOptionId(option)} className={classOf('tag')} onClick={onTagClick}>
            {formatValue(option)}
            {select.canRemove && (
              <button
                {...select.getRemoveProps(option)}
                aria-label={messages.remove(getOptionLabel(option))}
                className={classOf('remove')}
              >
                {icons.remove}
              </button>
            )}
          </span>
        ))}
      {isMulti && selected.length > maxTags && (
        <span className={`${classOf('tag')} ${classOf('more')}`} onClick={onTagClick}>
          {messages.more(selected.length - maxTags)}
        </span>
      )}
      {select.canClear && (
        <button {...select.clearProps} aria-label={messages.clear} className={classOf('clear')}>
          {icons.clear}
        </button>
      )}
      {ownIcon('arrow', icons.arrow)}

      {name &&
        values.map((value) => (
          <input key={value} type="hidden" name={name} form={form} value={value} disabled={isDisabled} />
        ))}
      {isRequired && !isDisabled && selected.length === 0 && (
        // A native select without options makes the browser stop the form and ask to select an item.
        <select
          required
          multiple
          form={form}
          tabIndex={-1}
          aria-hidden="true"
          onFocus={({ target }) => {
            // Redirecting during the focus event can leave Firefox's validation popup blocking clicks.
            queueMicrotask(() => {
              if (document.activeElement === target) triggerProps.ref.current?.focus();
            });
          }}
          style={unseen}
        />
      )}

      {select.isOpen && (
        <div {...select.menuProps} className={classOf('menu')}>
          {menuHeader}
          {select.isSearchable && (
            <div className={classOf('search')}>
              {ownIcon('search-icon', isSearchIconVisible ? icons.search : null)}
              <input {...select.searchProps} placeholder={messages.search} aria-label={messages.search} />
            </div>
          )}
          <div {...listProps} aria-label={messages.list} className={classOf('list')}>
            {select.groups.flatMap(({ label, options, start }, position) => {
              const rows = options.map((option, index) => (
                <div
                  key={getOptionId(option)}
                  {...select.getOptionProps(start + index)}
                  className={classOf('option')}
                >
                  {renderOption
                    ? renderOption(option, { isSelected: isSelected(option), searchText })
                    : getOptionLabel(option)}
                  {isSelected(option) && ownIcon('check', icons.check)}
                </div>
              ));
              if (label === undefined) return rows;
              const headingId = `${listProps.id}-heading-${position}`;
              return (
                <div key={headingId} role="group" aria-labelledby={headingId} className={classOf('group')}>
                  <div id={headingId} role="presentation" className={classOf('heading')}>
                    {label}
                  </div>
                  {rows}
                </div>
              );
            })}
            {select.canCreate && (
              <div {...select.createProps} className={`${classOf('option')} ${classOf('create')}`}>
                {messages.create(searchText.trim())}
              </div>
            )}
            {isLoading && select.options.length > 0 && ownIcon('loading', icons.loading)}
          </div>
          <div {...select.statusProps} className={classOf('status')}>
            {select.status && messages[select.status]}
          </div>
          {menuFooter}
        </div>
      )}
    </div>
  );
}

// Both drop the type parameter. React 18 still needs forwardRef to accept a ref.
export const Select = memo(forwardRef(SelectWithRef)) as <Option>(
  props: SelectProps<Option> & RefAttributes<HTMLButtonElement>,
) => ReactElement;
