import { useState } from 'react';

/** State that the parent takes over by passing `value`. */
export function useControlled<T>(value: T | undefined, defaultValue: T) {
  const [own, setOwn] = useState(defaultValue);
  return [value === undefined ? own : value, setOwn] as const;
}
