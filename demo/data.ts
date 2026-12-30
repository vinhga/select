import type { LoadOptions } from '../src/index.js';

export interface City {
  value: string;
  label: string;
}

const toOptions = (names: string[]): City[] => names.map((name) => ({ value: name, label: name }));

export const regions = [
  { label: 'Americas', options: toOptions(['Bogotá', 'Montréal', 'New York', 'San Francisco', 'São Paulo']) },
  { label: 'Asia', options: toOptions(['Bangkok', 'Mumbai', 'Seoul', 'Singapore', 'Tokyo']) },
  { label: 'Europe', options: toOptions(['Berlin', 'Kraków', 'London', 'Málaga', 'Zürich']) },
];
export const cities = regions.flatMap((region) => region.options);

export interface Person {
  id: number;
  name: string;
  role: string;
  email: string;
  isAway: boolean;
}

const surnames = ['Adams', 'Baker', 'Clark', 'Davis', 'Evans', 'Foster', 'Gray', 'Hughes'];
const names = ['Alice', 'Ben', 'Chloe', 'Daniel', 'Emma', 'Finn', 'Grace', 'Henry', 'Isla', 'Jack', 'Kate', 'Leo', 'Mia'];
const roles = ['Designer', 'Engineer', 'Product manager', 'Writer'];
export const people: Person[] = surnames
  .flatMap((surname) => names.map((name) => `${name} ${surname}`))
  .map((name, index) => ({
    id: index + 1,
    name,
    role: roles[index % roles.length]!,
    email: `${name.toLowerCase().replace(' ', '.')}@example.com`,
    isAway: index % 3 === 1,
  }));

const PAGE_SIZE = 20;

/** Stands in for a server that searches and answers page by page. */
export const loadPeople: LoadOptions<Person> = async ({ searchText, page }) => {
  await new Promise((resolve) => setTimeout(resolve, 700));
  const found = people.filter((person) => person.name.toLowerCase().includes(searchText.toLowerCase()));
  return { options: found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), hasMore: found.length > page * PAGE_SIZE };
};
