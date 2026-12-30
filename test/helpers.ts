import { page } from 'vitest/browser';

export interface Fruit {
  value: string;
  label: string;
  isDisabled?: boolean;
}

export const fruits: Fruit[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
  { value: 'mango', label: 'Mango' },
];

export const [apple, banana, cherry, mango] = fruits as [Fruit, Fruit, Fruit, Fruit];

/** Every select under test is labelled "Fruit". */
export const trigger = page.getByRole('combobox', { name: 'Fruit' });
export const search = page.getByRole('combobox', { name: 'Search' });
export const list = page.getByRole('listbox');
export const option = (name: string) => page.getByRole('option', { name, exact: true });

export const optionNames = () => page.getByRole('option').elements().map((element) => element.textContent);

/** The option a screen reader is told about, which is also the one Enter picks. */
export const activeOption = () => {
  const id = document.activeElement?.getAttribute('aria-activedescendant');
  return id ? document.getElementById(id)?.textContent : undefined;
};
