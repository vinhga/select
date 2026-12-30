import type { OptionGroup } from './types.js';

/** A string or a number is an option as it is: its own label and value. */
const read = (option: unknown, name: 'label' | 'value') =>
  typeof option === 'object' ? (option as Record<string, unknown>)[name] : option;

export const labelOf = (option: unknown) => String(read(option, 'label'));
export const idOf = (option: unknown) => read(option, 'value') as string | number;
export const isMarkedDisabled = (option: unknown) => Boolean((option as { isDisabled?: boolean }).isDisabled);

const isGroup = <Option>(entry: Option | OptionGroup<Option>): entry is OptionGroup<Option> =>
  typeof entry === 'object' && entry !== null && 'label' in entry && 'options' in entry;

/** An option outside any group becomes a group of its own, without a label. */
export const toGroup = <Option>(entry: Option | OptionGroup<Option>) =>
  isGroup(entry) ? entry : { label: undefined, options: [entry] };
