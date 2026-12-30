import { useControlled } from './useControlled.js';
/** Single and multi only differ here. Everywhere else the value is a list. */
function asList(props) {
    if (props.isMulti) {
        const { value, defaultValue, onChange } = props;
        return { value: value === null ? [] : value, defaultValue: defaultValue ?? [], onChange };
    }
    const { value, defaultValue, onChange } = props;
    const toList = (option) => (option === null ? [] : [option]);
    return {
        value: value === undefined ? undefined : toList(value),
        defaultValue: toList(defaultValue ?? null),
        onChange: (next) => onChange?.(next[0] ?? null),
    };
}
/** The selected options and the ways to change them. */
export function useSelection(props, getOptionId) {
    const { value, defaultValue, onChange } = asList(props);
    const [selected, setSelected] = useControlled(value, defaultValue);
    const ids = new Set(selected.map(getOptionId));
    const isSelected = (option) => ids.has(getOptionId(option));
    const change = (next) => {
        setSelected(next);
        onChange?.(next);
    };
    const remove = (option) => change(selected.filter((other) => getOptionId(other) !== getOptionId(option)));
    /** Picking a selected option again takes it out of a multi select. */
    const pick = (option) => {
        if (!isSelected(option))
            change(props.isMulti ? [...selected, option] : [option]);
        else if (props.isMulti)
            remove(option);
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
