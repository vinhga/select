import { useState } from 'react';
/** State that the parent takes over by passing `value`. */
export function useControlled(value, defaultValue) {
    const [own, setOwn] = useState(defaultValue);
    return [value === undefined ? own : value, setOwn];
}
