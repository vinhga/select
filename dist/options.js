/** A string or a number is an option as it is: its own label and value. */
const read = (option, name) => typeof option === 'object' ? option[name] : option;
export const labelOf = (option) => String(read(option, 'label'));
export const idOf = (option) => read(option, 'value');
export const isMarkedDisabled = (option) => Boolean(option.isDisabled);
const isGroup = (entry) => typeof entry === 'object' && entry !== null && 'label' in entry && 'options' in entry;
/** An option outside any group becomes a group of its own, without a label. */
export const toGroup = (entry) => isGroup(entry) ? entry : { label: undefined, options: [entry] };
