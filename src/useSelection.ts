import type { ValueProps } from './types.js';
import { useControlled } from './useControlled.js';

/** Single and multi only differ here. Everywhere else the value is a list. */
function asList<Option>(props: ValueProps<Option>) {
  if (props.isMulti) {
    const { value, defaultValue, onChange } = props;
    return { value: value === null ? [] : value, defaultValue: defaultValue ?? [], onChange };
  }

  const { value, defaultValue, onChange } = props;
  const toList = (option: Option | null) => (option === null ? [] : [option]);
  return {
    value: value === undefined ? undefined : toList(value),
    defaultValue: toList(defaultValue ?? null),
    onChange: (next: Option[]) => onChange?.(next[0] ?? null),
  };
}

/** The selected options and the ways to change them. */
export function useSelection<Option>(props: ValueProps<Option>, getOptionId: (option: Option) => string | number) {
  const { value, defaultValue, onChange } = asList(props);
  const [selected, setSelected] = useControlled<readonly Option[]>(value, defaultValue);
  const ids = new Set(selected.map(getOptionId));
  const isSelected = (option: Option) => ids.has(getOptionId(option));

  const change = (next: Option[]) => {
    setSelected(next);
    onChange?.(next);
  };

  const remove = (option: Option) =>
    change(selected.filter((other) => getOptionId(other) !== getOptionId(option)));

  /** Picking a selected option again takes it out of a multi select. */
  const pick = (option: Option) => {
    if (!isSelected(option)) change(props.isMulti ? [...selected, option] : [option]);
    else if (props.isMulti) remove(option);
  };

  return {
    selected,
    isSelected,
    pick,
    remove,
    clear: () => change([]),
    reset: () => setSelected(defaultValue),
  };
}
