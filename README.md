# @vinhga/select

**[Docs](https://vinhga-select.pages.dev/docs) · [Demo](https://vinhga-select.pages.dev) · [GitHub](https://github.com/vinhga/select)**

A lightweight React select with single and multiple selection, searchable options, and infinite scrolling.

## Install

Install directly from [GitHub](https://github.com/vinhga/select). With npm 12, first add [`allow-git=root`](https://docs.npmjs.com/cli/v12/using-npm/config/#allow-git) to your project’s `.npmrc`.

```sh
npm install github:vinhga/select
```

Import the component and stylesheet from `@vinhga/select`. The package supports React 18 and 19, including server rendering and the Next.js App Router.

<a id="use"></a>

## Usage

```tsx
import { useState } from 'react';
import { Select } from '@vinhga/select';
import '@vinhga/select/style.css';

const cities = [
  { value: 'ldn', label: 'London' },
  { value: 'nyc', label: 'New York' },
  { value: 'tyo', label: 'Tokyo' },
];
type City = (typeof cities)[number];

export function CityPicker() {
  const [city, setCity] = useState<City | null>(null);
  return <Select aria-label="City" options={cities} value={city} onChange={setCity} />;
}
```

The value is the option itself, or `null`. With `isMulti` it is a list of options:

```tsx
const [chosen, setChosen] = useState<City[]>([]);

<Select aria-label="Cities" options={cities} isMulti value={chosen} onChange={setChosen} />
```

To let the select keep the value itself, give it a `defaultValue`, or nothing at all. If you only keep the id, look the option up:

```tsx
const [cityId, setCityId] = useState<string>();

<Select
  aria-label="City"
  options={cities}
  value={cities.find((city) => city.value === cityId) ?? null}
  onChange={(city) => setCityId(city?.value)}
/>
```

A `<label>` names the select as well as `aria-label` does: point its `htmlFor` to the `id`, or put it around the select. With `isMulti` take the first way, or its name would hold the tags too.

## Examples

### Options

Strings and numbers can be options as they are:

```tsx
<Select aria-label="Size" options={['S', 'M', 'L']} />
```

For objects, the defaults are `label` for display and `value` for identity. If your fields have different names, supply the corresponding functions. Give each option a unique string or number as its ID.

```tsx
<Select aria-label="User" options={users} getOptionLabel={(user) => user.name} getOptionId={(user) => user.id} />
```

While your options are still on their way, `undefined` will do.

#### Groups

```tsx
const places = [
  { label: 'Asia', options: [{ value: 'tyo', label: 'Tokyo' }] },
  { label: 'Europe', options: [{ value: 'ldn', label: 'London' }] },
];

<Select options={places} />
```

You can mix individual options and groups. The select treats any object with both `label` and `options` as a group.

#### Options that cannot be picked

By default, `isDisabled: true` on an option prevents picking it. A custom `getOptionDisabled` replaces that check and receives the option and the current selection as an array. This example limits the selection to three cities.

```tsx
<Select options={cities} isMulti getOptionDisabled={(_, selected) => selected.length >= 3} />
```

In a multi select, you can still remove an already selected option when the limit is reached.

#### Creating options

With `onCreateOption`, the menu offers to create a new option even when there are partial matches. It skips empty text, waits for `isLoading` to finish and checks for an exact label among loaded and selected options, ignoring case. The callback receives the trimmed text. Add the option and select it in your callback.

```tsx
function TagPicker() {
  const [tags, setTags] = useState([{ value: 'urgent', label: 'urgent' }]);
  const [chosen, setChosen] = useState<typeof tags>([]);
  const create = (label: string) => {
    const tag = { value: label, label };
    setTags([...tags, tag]);
    setChosen([...chosen, tag]);
  };
  return <Select options={tags} isMulti value={chosen} onChange={setChosen} onCreateOption={create} />;
}
```

To offer that only for some texts, leave `onCreateOption` out for the others:

```tsx
const [text, setText] = useState('');

<Select options={emails} isMulti onSearch={setText} onCreateOption={text.includes('@') ? addEmail : undefined} />
```

### Search

The menu has a search box that looks through your options, whatever the case and the accents. `matchSearch` changes what counts as a match, `isSearchable={false}` takes the box away and `isSearchIconVisible={false}` only the magnifier in it.

When `isMenuClosedOnSelect` is false (the default with `isMulti`), picking an option keeps the search results and selects the text so you can type over it. Creating an option clears the search.

Closing the menu clears a nonempty search and calls `onSearch('')`. If you pass `searchText`, update it in `onSearch` to reflect the change.

Set `searchMode="api"` to skip local text filtering. Use `onSearch` to request results from your API. `isSelectedOptionHidden` still applies.

```tsx
<Select
  aria-label="User"
  options={users}
  getOptionLabel={(user) => user.name}
  getOptionId={(user) => user.id}
  searchMode="api"
  onSearch={setSearchText}
  isLoading={isLoading}
/>
```

[`useAsyncOptions`](#useasyncoptions) does that for you, and more: it waits for the typing to stop, drops answers that come too late, and loads page by page.

### Load more on scroll

Give `useAsyncOptions` a function that asks your API for one page, and spread what it returns on the select:

```tsx
import { Select, useAsyncOptions } from '@vinhga/select';

type User = { id: number; name: string };

function UserPicker() {
  const users = useAsyncOptions<User>(async ({ searchText, page, signal }) => {
    const response = await fetch(`/api/users?search=${encodeURIComponent(searchText)}&page=${page}`, { signal });
    if (!response.ok) throw new Error('Could not load users');
    const { users, hasMore } = await response.json();
    return { options: users, hasMore };
  });
  return <Select aria-label="User" {...users} getOptionLabel={(user) => user.name} getOptionId={(user) => user.id} />;
}
```

The first page loads when the menu opens. The menu asks for another page when fewer than 100 pixels remain below the visible list, including when the list is too short to scroll. A selected option can come from outside the loaded pages, so a form can start with a value before anything loads.

With React Query or the like, use the props underneath instead:

```tsx
const [searchText, setSearchText] = useState('');
const { data, hasNextPage, isFetching, fetchNextPage, error } = useInfiniteQuery({
  queryKey: ['users', searchText],
  queryFn: ({ pageParam, signal }) => fetchUsers({ searchText, page: pageParam, signal }),
  initialPageParam: 1,
  getNextPageParam: (last, pages) => (last.hasMore ? pages.length + 1 : undefined),
});

<Select
  aria-label="User"
  options={data?.pages.flatMap((page) => page.users)}
  getOptionLabel={(user) => user.name}
  getOptionId={(user) => user.id}
  searchMode="api"
  onSearch={setSearchText}
  isMoreAvailable={hasNextPage}
  onLoadMore={fetchNextPage}
  isLoading={isFetching}
  loadError={error}
/>
```

In jsdom, every list counts as too short to scroll. Expect requests while `isMoreAvailable` is true. A reported error or repeated pages without new options can stop automatic loading.

### Forms

Use `name` to submit option IDs from `getOptionId`. To associate the select with a form elsewhere on the page, also set `form` to its ID. An empty single select sends an empty string. A multi select sends one entry per selected option under the same name, so an empty selection sends no entries.

`isRequired` blocks submission while the selection is empty, even without a `name`. A disabled select skips validation and sends no entries. Resetting the form restores `defaultValue` for an uncontrolled select without calling `onChange`. If you pass `value`, reset it in the parent.

With React Hook Form, map the controller's `field.disabled` to `isDisabled` and spread the remaining fields.

```tsx
const { control } = useForm<{ city: City | null }>({ defaultValues: { city: null } });

<Controller
  name="city"
  control={control}
  render={({ field: { disabled, ...field } }) => (
    <Select {...field} aria-label="City" options={cities} isDisabled={disabled} />
  )}
/>
```

Do give the field a default value. `null` stands for nothing selected, but with `undefined` the select keeps a value of its own.

### Make it yours

This is the same select in the look of macOS, with nothing but about 100 lines of CSS. [See it live](https://vinhga-select.pages.dev/macos), next to its code.

<p><a href="https://vinhga-select.pages.dev/macos"><img src="images/macos.jpg" width="760" alt="A glass window with three selects on a wallpaper of blue, purple and orange waves. The menu of the last one is open, and blurs what is behind it"></a></p>

What follows goes from the least work to the most.

#### 1. CSS variables

Set them on `:root`, on a theme class or on a single select, as in `style={{ '--vselect-accent': 'teal' }}`.

```css
:root {
  --vselect-accent: rebeccapurple;
  --vselect-radius: 10px;
}
```

| The defaults | With those two variables |
| --- | --- |
| <img src="images/default.png" width="352" alt="An open multi select with a blue outline and blue check marks"> | <img src="images/variables.png" width="352" alt="The same select in purple, with rounder corners"> |

| Variable | Default |
| --- | --- |
| `--vselect-text`, `--vselect-background` | those of the page's `color-scheme`, light or dark |
| `--vselect-muted`, `--vselect-border`, `--vselect-highlight` | mixed from the text and the background |
| `--vselect-accent`, `--vselect-danger` | blue, red |
| `--vselect-radius`, `--vselect-height` | `6px`, `38px` |
| `--vselect-outline-width` | `2px` for the focus ring when the menu is open or the keyboard focuses the control |
| `--vselect-arrow-width` | `32px`, the room for the arrow |
| `--vselect-gap` | `4px`, between the control and the menu |
| `--vselect-align` | `start`. With `end`, a menu wider than its control keeps to the other side of it |

For a thinner focus ring on every select, set the width on `:root`.

```css
:root {
  --vselect-outline-width: 1px;
}
```

For a theme of your own, the text and the background are enough: the other colors follow.

#### 2. Your CSS

Each part has a class. `className` adds yours to the control, `classNames` to the parts in it:

```tsx
<Select options={cities} className="wide" classNames={{ menu: 'shadow', option: 'roomy' }} />
```

<p><img src="images/parts.png" width="646" alt="An open multi select, with the name of its class next to each part"></p>

| Class | `classNames` | |
| --- | --- | --- |
| `vselect` | | The control, with what is selected |
| `vselect-trigger` | `trigger` | The button in it, with the value of a single select or the placeholder |
| `vselect-tag`, `vselect-remove` | `tag`, `remove` | A selected option of a multi select, and its button |
| `vselect-more` | `more` | The tag that counts those that [`maxTags`](#4-the-options-and-the-value) leaves out |
| `vselect-clear` | `clear` | The button that empties the select |
| `vselect-menu` | `menu` | The menu |
| `vselect-search` | `search` | The search box: an icon and an `input` |
| `vselect-list` | `list` | The part that scrolls |
| `vselect-group`, `vselect-heading` | `group`, `heading` | A group of options, and its label |
| `vselect-option` | `option` | An option |
| `vselect-create` | `create` | The option that creates a new one |
| `vselect-status` | `status` | The loading, empty or error message |

Load your CSS after `style.css` to override the base styles with a single class. Use the state selectors below for active, focused or disabled elements. `style` sets inline styles on the control. The menu gets its position and height limit inline. Adjust them with `--vselect-gap`, `--vselect-align` and `maxMenuHeight`.

<p><img src="images/states.png" width="704" alt="A disabled, an invalid and an open select, with the name of the state next to each part"></p>

| State | Selector |
| --- | --- |
| Option under the mouse or the arrow keys | `.vselect-option[data-active]` |
| Selected option | `.vselect-option[aria-selected='true']` |
| Option that cannot be picked | `.vselect-option[aria-disabled='true']` |
| Control with an open menu | `.vselect[data-open]` |
| Closed control that the Tab key came to | `.vselect:has(> :focus-visible)` |
| Disabled, invalid control | `.vselect:has(> :disabled)`, `.vselect:has(> [aria-invalid='true'])` |
| Nothing selected yet | `.vselect-trigger[data-placeholder]` |
| Menu above the control | `.vselect-menu[data-side='top']` |

The scrollbar appears when the pointer enters the list. In Chromium and Safari, hovering directly over the thumb widens it from 4 to 6 px and mixes 10% of `--vselect-muted` into its usual `--vselect-border` color. The options stay in place. Firefox and touch devices keep their native thumb behavior.

To keep the thumb visible and set both colors, load these rules after `style.css`.

```css
.vselect-list::-webkit-scrollbar-thumb {
  background-color: rebeccapurple;
}
.vselect-list::-webkit-scrollbar-thumb:hover {
  background-color: indigo;
}
```

<p><img src="images/scrollbar.png" width="352" alt="An open menu with a slim purple scrollbar"></p>

A menu can be wider than its control, and the headings of groups can stay in view:

```css
.vselect-menu {
  width: max-content;
  min-width: var(--vselect-width); /* as wide as the control */
}
.vselect-heading {
  position: sticky;
  top: -6px;
  z-index: 1;
  background: var(--vselect-background, Canvas);
}
```

<p><img src="images/wide.png" width="352" alt="A narrow select with a wider menu, scrolled to its end. The heading Asia is still there, above the last options of its group"></p>

With Tailwind CSS 4, put the stylesheet in a layer, so that your utilities win:

```css
@import 'tailwindcss';
@import '@vinhga/select/style.css' layer(components);
```

#### 3. Icons

`icons` takes an element for each, from any icon library or your own:

```tsx
import { ArrowDown, CircleCheck, ListFilter, Minus, Trash } from 'lucide-react';

<Select
  options={cities}
  isMulti
  icons={{
    arrow: <ArrowDown size={16} />,
    clear: <Trash size={16} />,
    remove: <Minus size={16} />,
    check: <CircleCheck size={16} />,
    search: <ListFilter size={16} />,
  }}
/>
```

<p><img src="images/icons.png" width="352" alt="A select with an arrow, a trash can, minus signs, check marks in circles and a filter icon"></p>

| Icon | | The default one in CSS |
| --- | --- | --- |
| `arrow` | At the end of the control. It turns over while the menu is open | `.vselect::after` |
| `clear` | The button that empties the select | `.vselect-clear::before` |
| `remove` | The button in a tag | `.vselect-remove::before` |
| `check` | On a selected option | `.vselect-option::after` |
| `search` | In front of the search text | `.vselect-search::before` |
| `loading` | At the end of the list, while more options are on their way | `.vselect-list::after` |

`null` leaves an icon out, except for the two buttons. Your own ones are in `.vselect-arrow`, `.vselect-check`, `.vselect-search-icon` and `.vselect-loading`. If your arrow should not turn, set `.vselect-arrow { rotate: none; }`.

You need no icon library for this. An svg can stand in your code, be a text or be a file:

```tsx
const cross = `<svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
  <path d="M6 6l12 12M18 6L6 18" />
</svg>`;

<Select
  options={cities}
  isMulti
  icons={{
    arrow: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M6 9l6 6 6-6" />
      </svg>
    ),
    remove: <span dangerouslySetInnerHTML={{ __html: cross }} />,
    search: <img src="/search.svg" alt="" width={16} />,
  }}
/>
```

With `currentColor` an svg gets the color of the icon it replaces. A file in an `<img>` keeps its own colors. React puts `__html` on the page as it is, so only give it a text that you trust.

An icon in any other place goes into `renderOption`, `renderValue`, `placeholder`, `messages` or the label of a group.

#### 4. The options and the value

`renderOption` draws an option in the menu, `renderValue` what is selected: in the control, or in a tag. They can hold as many lines, pictures and labels as you like, and the control grows along:

```tsx
type Assignee = { id: number; name: string; role: string; email: string; isAway: boolean };

const card = (user: Assignee) => (
  <span className="card">
    <span className="avatar">{user.name[0]}</span>
    <span>
      <b>{user.name}</b>
      <small>{user.role}</small>
      <small>{user.email}</small>
    </span>
    <span className="badge">{user.isAway ? 'Away' : 'Online'}</span>
  </span>
);

<Select
  aria-label="Assignee"
  options={assignees}
  getOptionLabel={(user) => user.name}
  getOptionId={(user) => user.id}
  renderOption={card}
  renderValue={card}
/>
```

<p><img src="images/options.png" width="352" alt="Options with a picture, a name, a role, an e-mail address and a badge, and the selected one the same in the control"></p>

The classes in it are your own, here those of the [demo](demo/demo.css).

The search still goes by `getOptionLabel`. In `renderValue` use `span` and not `div`, since it goes into a button.

`renderOption` also gets `{ isSelected, searchText }`: whether that option is selected, for a checkbox of your own, and what is typed, to highlight what matches.

With `maxTags`, a multi select shows that many tags and counts the rest, as in “+3”. `maxTags={0}` leaves only the count.

#### 5. The texts

```tsx
<Select
  options={tags}
  isMulti
  isSearchIconVisible={false}
  onCreateOption={addTag}
  messages={{
    search: 'Find a tag',
    empty: 'Type to add a tag',
    create: (label) => `Add "${label}"`,
  }}
/>
```

| Before typing | After typing “urgent” |
| --- | --- |
| <img src="images/texts-empty.png" width="352" alt="A menu that says: Find a tag, Type to add a tag"> | <img src="images/texts-create.png" width="352" alt="A menu with one option that says: Add urgent"> |

| Message | Default |
| --- | --- |
| `loading` | Loading… |
| `empty` | No options |
| `error` | Could not load the options |
| `create(label)` | Create "label" |
| `more(count)` | +3, for the tags that `maxTags` leaves out |
| `search` | Search |
| `list`, `clear`, `remove(label)` | Options, Clear, Remove label. Only for screen readers |

#### 6. Something of yours in the menu

`menuHeader` goes above the search box, `menuFooter` to the end of the menu:

```tsx
<Select
  options={cities}
  isMulti
  value={chosen}
  onChange={setChosen}
  maxTags={2}
  menuFooter={
    <footer className="menu-footer">
      <button type="button" onClick={() => setChosen(cities)}>All</button>
      <button type="button" onClick={() => setChosen([])}>None</button>
    </footer>
  }
/>
```

<p><img src="images/footer.png" width="352" alt="A select with two tags and one that says +4. Its menu ends with the buttons All and None"></p>

From the search box, press Shift+Tab to reach controls in the header or Tab to reach the footer. To close the menu from a button, control [`isOpen`](#props) with `onOpenChange` and set it to `false` in the click handler.

#### 7. Your own elements

With [`useSelect`](#useselect) you write all of the markup yourself.

#### Common changes

The CSS below is for every select. For some of them, give those a `className` and put it in front: `.mine .vselect-menu`.

| Another ring | An icon in front |
| --- | --- |
| <img src="images/ring.png" width="352" alt="An open select with a wide, light blue ring"> | <img src="images/icon.png" width="352" alt="A closed select with a pin in front of its text"> |

```css
/* Set the width on the control and give the ring its own color. */
.vselect {
  --vselect-outline-width: 4px;
}
.vselect:is([data-open], :has(> :focus-visible)) {
  outline-color: rgb(59 130 246 / 0.4);
}

/* An icon in front */
.vselect {
  padding-inline-start: 34px;
  background: url('/pin.svg') 10px / 16px no-repeat Canvas;
}
```

| Round tags | Only a count |
| --- | --- |
| <img src="images/tags.png" width="352" alt="Three round, blue tags"> | <img src="images/count.png" width="352" alt="A closed select that says: 3 selected"> |

```css
/* Round tags */
.vselect-tag {
  border-radius: 99px;
  background: #dbeafe;
  color: #1e40af;
}

/* Only a count, with maxTags={0} and messages={{ more: (count) => `${count} selected` }} */
.vselect-more {
  padding: 0;
  background: none;
}
```

| Options from edge to edge | The check mark in front |
| --- | --- |
| <img src="images/edges.png" width="352" alt="Options as wide as the menu. The selected one is light blue"> | <img src="images/check.png" width="352" alt="Options with the check mark on their left"> |

```css
/* Options from edge to edge */
.vselect-list {
  padding: 0;
  scrollbar-width: none;
}
.vselect-option {
  padding: 9px 28px 9px 12px;
  border-radius: 0;
}
.vselect-option[aria-selected='true'] {
  background: #dbeafe;
}

/* The check mark in front */
.vselect-option {
  padding-inline: 28px 6px;
}
.vselect-option::after {
  inset-inline: 11px auto;
}
```

Without `scrollbar-width: none`, the scrollbar can take up space at the edge of the list.

| A wider menu, at the end of the control | A sheet on a phone |
| --- | --- |
| <img src="images/end.png" width="352" alt="A narrow select on the right, with a wider menu that ends where the select ends"> | <img src="images/sheet.png" width="352" alt="A menu as wide as the screen at its lower end. The page behind it is dark"> |

```css
/* A wider menu, at the end of the control */
.vselect-menu {
  --vselect-align: end;
  width: 260px;
}

/* A sheet on a phone. Important, since the menu gets its place inline. */
@media (width < 500px) {
  .vselect-menu {
    --vselect-gap: 0px;
    position: fixed !important;
    inset: auto 0 0 !important;
    width: auto;
    max-height: 60dvh !important;
    border-radius: 16px 16px 0 0;
  }
  .vselect-menu::backdrop {
    background: rgb(0 0 0 / 0.4);
  }
}
```

Give the select in a sheet `isSearchable={false}`. A search box brings up the keyboard, and that would cover most of the options.

| A label that moves up | Once the menu is open, or something is selected |
| --- | --- |
| <img src="images/label.png" width="352" alt="A select with the word Destination in it"> | <img src="images/label-up.png" width="352" alt="The same select, open, with the word Destination on its upper edge"> |

```tsx
<div className="field">
  <Select id="destination" options={cities} placeholder="" />
  <label htmlFor="destination">Destination</label>
</div>
```

```css
.field {
  position: relative;
}
.field > label {
  position: absolute;
  top: 8px;
  left: 8px;
  padding: 0 4px;
  background: Canvas;
  pointer-events: none;
  transition: 0.15s;
}
.vselect:is([data-open], :not(:has(> [data-placeholder]))) + label {
  top: -9px;
  font-size: 12px;
}
```

The menu can open with an animation. It closes at once:

```css
.vselect-menu {
  animation: open 0.15s;
}
@keyframes open {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
}
```

#### One select for your whole app

Set your defaults in one place:

```tsx
import { Select, type SelectProps } from '@vinhga/select';

export function AppSelect<Option>(props: SelectProps<Option>) {
  return <Select icons={icons} messages={messages} classNames={classNames} {...props} />;
}
```

## API

### Props

| Prop | Default | |
| --- | --- | --- |
| `options` | Required | An array of options or groups. Pass `undefined` while loading |
| `value`, `defaultValue`, `onChange(value)` | Empty selection | One option or `null`. With `isMulti`, `onChange` receives an array. Both `null` and `[]` clear a controlled multi select |
| `isMulti` | `false` | Lets more than one option be selected |
| `getOptionLabel(option)` | `String(option.label)` for objects, `String(option)` otherwise | The text of an option |
| `getOptionId(option)` | `option.value`, or the string or number itself | What tells an option from the others |
| `getOptionDisabled(option, selected)` | `option.isDisabled` | Return `true` to block an unselected option. `selected` is always an array |
| `isSelectedOptionHidden` | `false` | Leaves the selected ones out of the menu |
| `isSearchable` | `true` | The search box in the menu |
| `isSearchIconVisible` | `true` | The magnifier in it |
| `searchMode` | `'list'` | `'api'` when you search yourself. See [Search](#search) |
| `matchSearch(option, searchText)` | Label contains the trimmed text, ignoring case and accents | Filters options in `'list'` mode |
| `searchText`, `onSearch(searchText)` | `''` | Control the text and receive changes |
| `onCreateOption(label)` | | Offers to [create an option](#creating-options) when no label matches exactly |
| `isLoading` | `false` | Shows a loading message for an empty list or a spinner below existing options |
| `loadError` | | A truthy value shows `messages.error` |
| `isMoreAvailable`, `onLoadMore()` | `isMoreAvailable` is `false` | [Ask for another page](#load-more-on-scroll) near the end of the list |
| `isClearable` | same as `isMulti` | The button that empties the select |
| `name`, `form` | | Field name and optional [form](#forms) ID |
| `isRequired` | `false` | Requires a selection to submit the form |
| `isDisabled` | `false` | Keeps the menu closed even with `isOpen={true}` and excludes the field from submission |
| `isOpen`, `isOpenByDefault`, `onOpenChange(isOpen)` | Initially closed | Use `isOpen` for a controlled menu or `isOpenByDefault` for its initial state. `onOpenChange` reports requests to open or close |
| `isMenuClosedOnSelect` | `true`, or `false` with `isMulti` | Closes the menu after a pick |
| `maxMenuHeight` | `300` | In pixels |
| `placeholder` | `Select…` | Shows while nothing is selected |
| `className`, `style`, `classNames`, `icons`, `messages` | | See [Make it yours](#make-it-yours) |
| `renderOption(option, { isSelected, searchText })` | the label | Draws an option in the menu |
| `renderValue(option)` | the label | Draws what is selected |
| `maxTags` | `Infinity` | With `isMulti`, limits visible tags and counts the rest |
| `menuHeader`, `menuFooter` | | Something of yours in the menu, above the search box and at the end |
| `onFocus`, `onBlur` | | For the select as a whole |
| `isAutoFocused` | `false` | Focuses the trigger on mount |
| `id`, `tabIndex`, `data-*`, `ref` | `tabIndex` is `0` | Target the trigger button. Its tab index becomes `-1` while the search box is open |
| `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-invalid`, `aria-errormessage` | | Name, describe or mark the trigger as invalid |

### Hooks

#### useAsyncOptions

Loads options from an API, page by page, as the menu asks for them.

```tsx
const cities = useAsyncOptions(loadCities, { deps: [countryId] });

<Select {...cities} />
```

The first argument is a function that gets one page. It is called with an object:

| | |
| --- | --- |
| `searchText` | What is typed in the search box, `''` at first |
| `page` | `1`, `2` and so on. A new search starts at `1` again |
| `signal` | Give it to `fetch`, to stop a request that is no longer needed |

The loader returns a promise of `{ options, hasMore }`. The hook maps the page's `hasMore` field to the `isMoreAvailable` prop. If the loader throws, the menu shows the `error` message and retries when the user returns to the end of the list or reopens the menu.

The second argument is optional:

| | Default | |
| --- | --- | --- |
| `debounce` | `300` | Milliseconds to wait before requesting the first page of a nonempty search. Empty searches and later pages load immediately |
| `deps` | `[]` | Starts over when one of these changes, like the country that a list of cities depends on |

What it returns is made to be spread on a `Select`, or given to `useSelect`:

| | |
| --- | --- |
| `options` | All that is loaded so far |
| `isLoading`, `loadError`, `isMoreAvailable` | How it is going |
| `onLoadMore()` | Loads the next page, or the one that failed. Does nothing while one is loading |
| `onSearch(searchText)` | Starts over with another text |
| `searchMode` | Always `'api'` |

#### useSelect

`useSelect` handles keyboard input, focus, menu placement, search and loading more. It takes `UseSelectProps` and returns props for your elements. Pass `isOpen` to control the menu. The returned `select.isOpen` reflects whether the menu is visible, including when `isDisabled` keeps it closed.

```tsx
function CityFilter() {
  const select = useSelect({ options: cities, isMulti: true, 'aria-label': 'Filter by city' });
  return (
    <div {...select.rootProps}>
      <button {...select.triggerProps}>{select.selected.length} selected</button>
      {select.isOpen && (
        <div {...select.menuProps}>
          <input {...select.searchProps} aria-label="Search" />
          <ul {...select.listProps} aria-label="Cities">
            {select.options.map((city, index) => (
              <li key={city.value} {...select.getOptionProps(index)}>
                {city.label}
              </li>
            ))}
          </ul>
          <button type="button" onClick={select.close}>Done</button>
        </div>
      )}
    </div>
  );
}
```

With a checkbox in the options, two more buttons and some CSS, it can look like this. The code is in the [demo](demo/main.tsx), under `Filter`.

<p><img src="images/hook.png" width="352" alt="A round button that says City 2, above a menu with checkboxes and the buttons All, None and Done"></p>

| Props for | |
| --- | --- |
| `rootProps` | The element around everything |
| `triggerProps` | The `button` that opens the menu |
| `menuProps` | The menu. Render it only while `isOpen` |
| `searchProps` | The `input` in the menu. Leave it out with `isSearchable: false` |
| `listProps` | The element around the options. As a direct child of the menu it scrolls |
| `getOptionProps(index)` | An option, by its place in `options` |
| `createProps` | The row that creates an option, if `canCreate` |
| `statusProps` | The line that shows the `status`. Keep it there when it is empty, so that screen readers notice a new text |
| `clearProps` | A `button` that empties the select, if `canClear` |
| `getRemoveProps(option)` | A `button` that takes out a selected option, if `canRemove` |

| Also returned | |
| --- | --- |
| `isOpen`, `close()` | Whether the menu is open, and a way to close it |
| `selected`, `isSelected(option)` | What is selected, always as a list, and whether an option is in it |
| `options` | The visible options after filtering and applying `isSelectedOptionHidden`, in menu order |
| `groups` | The same by group: `{ label, options, start }`, where `start` is the place of its first option in `options` |
| `status` | `'loading'`, `'empty'`, `'error'` or `null` |
| `canCreate`, `canClear`, `canRemove` | Whether to show the row and the buttons above |
| `searchText`, `isSearchable`, `getOptionLabel`, `getOptionId` | As you gave them, or the defaults |

Give the search box, list and icon buttons accessible names. With `useSelect`, supply your own hidden inputs for form submission and validation for required fields. The hook sets `aria-required` on the trigger. The `Select` component adds the native form controls.

`Select` itself is built on it: [src/Select.tsx](src/Select.tsx) shows every part in use.

## Keyboard

| Key | On the closed select |
| --- | --- |
| <kbd>Enter</kbd> <kbd>Space</kbd> <kbd>↓</kbd> <kbd>↑</kbd> | Opens the menu |
| A letter | Opens the menu and searches. Without a search box it goes to the option that starts with it |
| <kbd>Backspace</kbd> | Takes out the last one with `isMulti`, or empties a `isClearable` select |

| Key | In the open menu |
| --- | --- |
| <kbd>↓</kbd> <kbd>↑</kbd> | The next or the previous option |
| <kbd>Page Down</kbd> <kbd>Page Up</kbd> | Ten options further or back |
| <kbd>Home</kbd> <kbd>End</kbd> | The first or the last option. In a search text they move the caret |
| <kbd>Enter</kbd> | Picks the active option |
| <kbd>Space</kbd> | Without a search box, continues a typed name such as “New York” or picks the active option after a 500 ms pause |
| <kbd>Backspace</kbd> | As above, once the search is empty |
| <kbd>Esc</kbd> | Closes the menu |
| <kbd>Tab</kbd> / <kbd>Shift</kbd>+<kbd>Tab</kbd> | Moves forward or backward through focusable controls. Leaving the select closes the menu without picking an option |

## Performance

A basic single select uses two elements when closed. The minified, gzipped package is about 5.7 kB of JavaScript and 1.9 kB of CSS, excluding React.

A select renders again when one of its props changes, not each time your page does. So make `options`, `icons` and functions like `renderOption` outside of your component, or keep them with `useMemo` and `useCallback`:

```tsx
import { ArrowDown } from 'lucide-react';

const icons = { arrow: <ArrowDown size={16} /> };

function CityPicker() {
  const [city, setCity] = useState<City | null>(null);
  return <Select options={cities} icons={icons} value={city} onChange={setCity} />;
}
```

When they are new in every render, all works the same, but the select renders along with your page.

Every option in the open menu is an element on the page. On a recent laptop 1,000 of them show in about 10 ms and 5,000 in 50 ms. If you have more, [load them as the list scrolls](#load-more-on-scroll).

## TypeScript

The type of an option comes from `options`, so `onChange` gets a `City | null`, or a `City[]` with `isMulti`. That takes TypeScript 5.4 or later.

These types are there too: `SelectProps`, `UseSelectProps`, `OptionGroup`, `LoadOptions` for the function you give to `useAsyncOptions`, and `SelectClassNames`, `SelectIcons` and `SelectMessages`.

## Coming from react-select

| react-select | Here |
| --- | --- |
| `required`, `autoFocus` | `isRequired`, `isAutoFocused` |
| `hideSelectedOptions` | `isSelectedOptionHidden` |
| `filterOption` | `matchSearch`, or `searchMode="api"` instead of `null` |
| `inputValue`, `onInputChange` | `searchText`, `onSearch` |
| `getOptionValue`, `isOptionDisabled` | `getOptionId`, `getOptionDisabled` |
| `formatOptionLabel` | `renderOption` and `renderValue` |
| `menuIsOpen`, `defaultMenuIsOpen` | `isOpen`, `isOpenByDefault` |
| `onMenuOpen`, `onMenuClose` | `onOpenChange` |
| `closeMenuOnSelect` | `isMenuClosedOnSelect` |
| `react-select/async`, `loadOptions` | `useAsyncOptions` |
| `react-select/creatable` | `onCreateOption` |
| `onMenuScrollToBottom` | `onLoadMore` with `isMoreAvailable` |
| `components` | `icons`, `renderOption`, `renderValue`, `menuHeader`, `menuFooter`, or `useSelect` |
| `styles`, `theme`, `classNamePrefix` | CSS variables and `classNames` |
| `noOptionsMessage`, `loadingMessage`, `formatCreateLabel` | `messages` |
| `inputId` | `id` |
| `menuPortalTarget`, `menuPosition` | Not needed |

`onChange` receives the new selection and `onSearch` receives the search text. `matchSearch` gets the original option and the search text. To disable one option, set `isDisabled: true` on that option.

A multi select keeps its menu open and shows selected options by default. Set `isMenuClosedOnSelect` and `isSelectedOptionHidden` to close after each pick and hide selected options on the next open.

## Browsers

In Chrome and Edge 114+, Safari 17+ and Firefox 125+, the menu uses the browser’s top layer so parent elements can’t clip it. In older browsers the menu opens directly below the control.

## Development

```sh
git clone https://github.com/vinhga/select.git
cd select
npm ci
npm run dev
```

Open the URL printed by Vite for the demo, or append `/docs.html` for the documentation.

```sh
npm test          # in the Chrome that you have, headless
npm run check     # types
npm run dist      # builds the package in dist/
npm run pictures  # takes the pictures above again, from the demo
npm run site      # builds the demo, and the docs out of this README
```

After changing the library, run `npm run dist` and commit the updated `dist/` files with your changes. GitHub installs use these files directly. The demo and docs build goes to `demo/dist/`.
