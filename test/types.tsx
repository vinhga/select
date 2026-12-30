/** Nothing here runs. `npm run check` proves that the types hold. */
import type { CSSProperties } from 'react';
import { expectTypeOf } from 'vitest';
import { Select, type SelectProps, useAsyncOptions, useSelect } from '../src/index.js';

interface User {
  id: number;
  name: string;
}
declare const users: User[];
declare const user: User;

type BooleanProps<T> = {
  [Key in keyof T]-?: T[Key] extends boolean | undefined ? Key : never;
}[keyof T];

expectTypeOf<BooleanProps<SelectProps<User>>>().toExtend<`is${Capitalize<string>}`>();

const expectOne = (value: User | null) => expectTypeOf(value).toEqualTypeOf<User | null>();

export const single = (
  <Select options={users} value={user} onChange={(value) => expectTypeOf(value).toEqualTypeOf<User | null>()} />
);
export const multi = (
  <Select options={users} isMulti value={users} onChange={(value) => expectTypeOf(value).toEqualTypeOf<User[]>()} />
);
export const setter = <Select options={users} onChange={expectOne} />;

// @ts-expect-error A multi select holds a list.
export const oneInMulti = <Select options={users} isMulti value={user} />;
// @ts-expect-error A single select holds one option.
export const listInSingle = <Select options={users} value={users} />;
// @ts-expect-error The value is the option, not its id.
export const idAsValue = <Select options={users} value={1} />;
// @ts-expect-error There is no such part.
export const unknownPart = <Select options={users} classNames={{ arrow: 'big' }} />;

declare const style: CSSProperties;
export const styled = <Select options={users} style={style} />;
export const themed = <Select options={users} style={{ width: 200, '--vselect-accent': 'teal' }} />;
// @ts-expect-error There is no such property.
export const unknownStyle = <Select options={users} style={{ widht: 200 }} />;

export const grouped = (
  <Select
    options={[{ label: 'Staff', options: users }]}
    onChange={(value) => expectTypeOf(value).toEqualTypeOf<User | null>()}
  />
);
export const accessors = (
  <Select options={users} getOptionLabel={(option) => option.name} getOptionId={(option) => option.id} />
);

export const strings = (
  <Select options={['S', 'M', 'L']} onChange={(value) => expectTypeOf(value).toEqualTypeOf<string | null>()} />
);
declare const later: User[] | undefined;
export const notThereYet = (
  <Select options={later} onChange={(value) => expectTypeOf(value).toEqualTypeOf<User | null>()} />
);

/** An app's own select, with its defaults. */
export function AppSelect<Option>(props: SelectProps<Option>) {
  return <Select messages={{ empty: 'Nothing found' }} {...props} />;
}
export const wrapped = (
  <AppSelect options={users} isMulti onChange={(value) => expectTypeOf(value).toEqualTypeOf<User[]>()} />
);

export function Async() {
  const options = useAsyncOptions(async (request) => {
    expectTypeOf(request).toEqualTypeOf<{ searchText: string; page: number; signal: AbortSignal }>();
    return { options: users, hasMore: false };
  });
  return <Select {...options} onChange={(value) => expectTypeOf(value).toEqualTypeOf<User | null>()} />;
}

export function Headless() {
  const select = useSelect({ options: users, isMulti: true });
  expectTypeOf(select.selected).toEqualTypeOf<readonly User[]>();
  return <section {...select.rootProps} />;
}
