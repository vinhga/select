import { type ReactNode, StrictMode, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Select, useAsyncOptions, useSelect } from '../src/index.js';
import '../src/style.css';
import { cities, type City, loadPeople, people, type Person, regions } from './data.js';
import './demo.css';

interface ExampleProps {
  title: string;
  /** The heading in the docs that has the code. */
  docs: string;
  note: string;
  children: ReactNode;
}

function Example({ title, docs, note, children }: ExampleProps) {
  return (
    <section>
      <h2>
        {title}
        <a href={`./docs.html#${docs}`} aria-label={`Docs: ${title}`}>
          Docs
        </a>
      </h2>
      <p>{note}</p>
      {children}
    </section>
  );
}

function LoadMore() {
  const people = useAsyncOptions(loadPeople);
  return (
    <Select
      aria-label="Person"
      {...people}
      getOptionLabel={(person) => person.name}
      getOptionId={(person) => person.id}
      placeholder="Pick a person"
    />
  );
}

const Avatar = ({ person }: { person: Person }) => <span className="avatar">{person.name[0]}</span>;

const Card = ({ person }: { person: Person }) => (
  <span className="card">
    <Avatar person={person} />
    <span>
      <b>{person.name}</b>
      <small>{person.role}</small>
      <small>{person.email}</small>
    </span>
    <span className="badge" data-away={person.isAway || undefined}>
      {person.isAway ? 'Away' : 'Online'}
    </span>
  </span>
);

const personProps = {
  options: people,
  getOptionLabel: (person: Person) => person.name,
  getOptionId: (person: Person) => person.id,
  renderOption: (person: Person) => <Card person={person} />,
};

const Icon = ({ path }: { path: string }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d={path} />
  </svg>
);
const icons = {
  arrow: <Icon path="M12 4v16M5 13l7 7 7-7" />,
  clear: <Icon path="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />,
  remove: <Icon path="M6 12h12" />,
  check: <Icon path="M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M8 12l3 3 5-6" />,
  search: <Icon path="M4 6h16M7 12h10M10 18h4" />,
};

function Creatable() {
  const [tags, setTags] = useState<City[]>([]);
  const create = (label: string) => setTags([...tags, { value: label, label }]);
  return (
    <Select
      aria-label="Tags"
      options={tags}
      isMulti
      value={tags}
      onChange={setTags}
      onCreateOption={create}
      isSelectedOptionHidden
      isSearchIconVisible={false}
      placeholder="Add tags"
      messages={{ search: 'Find a tag', empty: 'Type to add a tag', create: (label) => `Add "${label}"` }}
    />
  );
}

function AllOrNone() {
  const [value, setValue] = useState(cities.slice(0, 6));
  return (
    <Select
      aria-label="Cities to visit"
      options={cities}
      isMulti
      value={value}
      onChange={setValue}
      maxTags={2}
      menuFooter={
        <footer className="menu-footer">
          <button type="button" onClick={() => setValue(cities)}>
            All
          </button>
          <button type="button" onClick={() => setValue([])}>
            None
          </button>
        </footer>
      }
    />
  );
}

function InForm() {
  const [sent, setSent] = useState('');
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSent(new URLSearchParams(new FormData(event.currentTarget) as never).toString());
      }}
    >
      <label>
        City
        <Select options={cities} name="city" isRequired isClearable />
      </label>
      <button>Send</button>
      <output>{sent}</output>
    </form>
  );
}

function InDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button onClick={() => dialog.current?.showModal()}>Open the dialog</button>
      <dialog ref={dialog}>
        <Select aria-label="City in a dialog" options={cities} />
        <button onClick={() => dialog.current?.close()}>Close</button>
      </dialog>
    </>
  );
}

/** The same behavior, on elements of your own. */
function Filter() {
  const [value, setValue] = useState<City[]>([]);
  const select = useSelect({ options: cities, isMulti: true, value, onChange: setValue, 'aria-label': 'Filter by city' });
  return (
    <div {...select.rootProps} className="filter">
      <button {...select.triggerProps}>
        City {value.length > 0 && <span className="count">{value.length}</span>}
      </button>
      {select.isOpen && (
        <div {...select.menuProps} className="filter-menu">
          <input {...select.searchProps} aria-label="Search" placeholder="Search" />
          <ul {...select.listProps} aria-label="Cities">
            {select.options.map((city, index) => (
              <li key={city.value} {...select.getOptionProps(index)}>
                <input type="checkbox" checked={select.isSelected(city)} readOnly tabIndex={-1} aria-hidden="true" />
                {city.label}
              </li>
            ))}
          </ul>
          <footer>
            <button onClick={() => setValue(cities)}>All</button>
            <button onClick={() => setValue([])}>None</button>
            <button onClick={select.close}>Done</button>
          </footer>
        </div>
      )}
    </div>
  );
}

function App() {
  const [isDark, setIsDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches);
  return (
    <main style={{ colorScheme: isDark ? 'dark' : 'light' }}>
      <header>
        <h1>@vinhga/select</h1>
        <a href="./docs.html">Docs</a>
        <a href="./macos.html">macOS look</a>
        <a href="https://github.com/vinhga/select">GitHub</a>
        <button onClick={() => setIsDark(!isDark)}>{isDark ? 'Light' : 'Dark'}</button>
      </header>
      <div className="examples">
        <Example title="Single" docs="usage" note="Searching ignores case and accents: try “sao paulo”.">
          <Select aria-label="City" options={cities} isClearable />
        </Example>
        <Example title="Multi" docs="usage" note="Backspace takes the last tag out.">
          <Select aria-label="Cities" options={cities} isMulti defaultValue={cities.slice(5, 8)} />
        </Example>
        <Example
          title="Load more"
          docs="load-more-on-scroll"
          note="Pages of 20 as you scroll. The server does the searching."
        >
          <LoadMore />
        </Example>
        <Example
          title="Several lines"
          docs="4-the-options-and-the-value"
          note="renderOption draws the options, renderValue what is selected."
        >
          <Select
            aria-label="Assignee"
            {...personProps}
            defaultValue={people[0]}
            renderValue={(person) => <Card person={person} />}
          />
        </Example>
        <Example title="Several lines in a tag" docs="4-the-options-and-the-value" note="The same with isMulti.">
          <Select
            aria-label="Team"
            {...personProps}
            isMulti
            defaultValue={people.slice(1, 3)}
            renderValue={(person) => (
              <span className="card">
                <Avatar person={person} />
                <span>
                  <b>{person.name}</b>
                  <small>{person.role}</small>
                </span>
              </span>
            )}
          />
        </Example>
        <Example
          title="Your own icons"
          docs="3-icons"
          note="icons takes anything React can show, from any icon library."
        >
          <Select aria-label="City with icons" options={cities} isMulti defaultValue={cities.slice(0, 2)} icons={icons} />
        </Example>
        <Example title="Groups" docs="groups" note="Every group has a heading.">
          <Select aria-label="Cities by region" options={regions} isMulti defaultValue={cities.slice(0, 2)} />
        </Example>
        <Example
          title="Your own buttons in the menu"
          docs="6-something-of-yours-in-the-menu"
          note="menuFooter holds the buttons, maxTags counts the rest of the tags."
        >
          <AllOrNone />
        </Example>
        <Example title="Only a count" docs="common-changes" note="maxTags={0}, and messages for the words.">
          <Select
            aria-label="Cities to count"
            options={cities}
            isMulti
            defaultValue={cities.slice(0, 3)}
            maxTags={0}
            messages={{ more: (count) => `${count} selected` }}
            classNames={{ more: 'plain' }}
          />
        </Example>
        <Example title="Without a search box" docs="search" note="isSearchable={false}. Typing jumps to an option.">
          <Select aria-label="City without a search" options={cities} isSearchable={false} />
        </Example>
        <Example title="Create" docs="creating-options" note="onCreateOption adds what is not there yet.">
          <Creatable />
        </Example>
        <Example title="Theme" docs="1-css-variables" note="A few CSS variables.">
          <div className="theme">
            <Select aria-label="Themed city" options={cities} isMulti defaultValue={cities.slice(0, 2)} />
          </div>
        </Example>
        <Example title="A label that moves up" docs="common-changes" note="A few lines of CSS around the select.">
          <div className="field">
            <Select id="destination" options={cities} placeholder="" />
            <label htmlFor="destination">Destination</label>
          </div>
        </Example>
        <Example title="Your own markup" docs="useselect" note="useSelect gives the behavior, the elements are yours.">
          <Filter />
        </Example>
        <Example title="Form" docs="forms" note="name, isRequired, reset and labels work like a native field.">
          <InForm />
        </Example>
        <Example title="States" docs="2-your-css" note="Disabled, invalid, and options that cannot be picked.">
          <div className="states">
            <Select aria-label="Disabled" options={cities} defaultValue={cities[0]} isDisabled />
            <Select aria-label="Invalid" options={cities} aria-invalid />
            <Select
              aria-label="Three at most"
              options={cities}
              isMulti
              getOptionDisabled={(_, selected) => selected.length >= 3}
              placeholder="Three at most"
            />
          </div>
        </Example>
        <Example title="Dialog" docs="browsers" note="The menu is never cut off.">
          <InDialog />
        </Example>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
