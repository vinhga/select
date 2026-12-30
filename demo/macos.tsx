import { type CSSProperties, type ReactNode, StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { highlight } from 'sugar-high';
import { Select } from '../src/index.js';
import '../src/style.css';
import { cities, people, type Person, regions } from './data.js';
import './desktop.css';
import './macos.css';
import css from './macos.css?raw';

const calendars = [
  { value: 'work', label: 'Work', color: '#0a84ff' },
  { value: 'family', label: 'Family', color: '#ff375f' },
  { value: 'travel', label: 'Travel', color: '#ff9f0a' },
  { value: 'sports', label: 'Sports', color: '#30d158' },
  { value: 'birthdays', label: 'Birthdays', color: '#bf5af2' },
];

const LIGHTS = ['#ff5f57', '#febc2e', '#28c840'];

/** On a phone, the search box of an open menu would bring up the keyboard. */
const hasMouse = matchMedia('(hover: hover)').matches;

function Window({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="window">
      <header className="title-bar">
        {LIGHTS.map((color) => (
          <span key={color} className="light" style={{ background: color }} />
        ))}
        {title}
      </header>
      {children}
    </section>
  );
}

const Calendar = ({ label, color }: (typeof calendars)[number]) => (
  <span className="calendar">
    <span className="dot" style={{ background: color }} />
    {label}
  </span>
);

const Guest = ({ person, name }: { person: Person; name: string }) => (
  <span className="guest">
    <span className="photo" style={{ '--hue': person.id * 137 } as CSSProperties}>
      {name[0]}
    </span>
    {name}
  </span>
);

function App() {
  const [isDark, setIsDark] = useState(false);
  return (
    <div className={isDark ? 'desktop dark' : 'desktop'}>
      <nav className="menu-bar">
        <b>@vinhga/select</b>
        <a href="./">Demo</a>
        <a href="./docs.html">Docs</a>
        <a href="https://github.com/vinhga/select">GitHub</a>
        <button onClick={() => setIsDark(!isDark)}>{isDark ? 'Light' : 'Dark'}</button>
      </nav>
      <main className="windows">
        <Window title="New Event">
          <div className="fields">
            <div className="field">
              <label htmlFor="calendar">Calendar</label>
              <Select
                id="calendar"
                options={calendars}
                defaultValue={calendars[0]}
                isSearchable={false}
                renderOption={Calendar}
                renderValue={Calendar}
              />
            </div>
            <div className="field">
              <label htmlFor="guests">Guests</label>
              <Select
                id="guests"
                options={people}
                isMulti
                defaultValue={people.slice(0, 3)}
                getOptionLabel={(person) => person.name}
                getOptionId={(person) => person.id}
                renderOption={(person) => <Guest person={person} name={person.name} />}
                renderValue={(person) => <Guest person={person} name={person.name.split(' ')[0]!} />}
              />
            </div>
            <div className="field">
              <label htmlFor="city">City</label>
              <Select id="city" options={regions} defaultValue={cities[2]} isOpenByDefault={hasMouse} />
            </div>
          </div>
        </Window>
        <Window title="macos.css">
          <pre className="code" dangerouslySetInnerHTML={{ __html: highlight(css, { lang: 'css' }) }} />
        </Window>
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
