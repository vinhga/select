import { readFileSync } from 'node:fs';
import { marked } from 'marked';
import { highlight } from 'sugar-high';
import { defineConfig } from 'vite';

const LANGUAGES = { tsx: 'typescript', css: 'css', sh: 'plaintext' };

/** The name that GitHub gives a heading, since the README links to those. */
const idOf = (heading) => heading.toLowerCase().replace(/[^\w\- ]/g, '').replaceAll(' ', '-');

marked.use({
  renderer: {
    heading({ text, tokens, depth }) {
      return `<h${depth} id="${idOf(text)}">${this.parser.parseInline(tokens)}</h${depth}>`;
    },
    code({ text, lang }) {
      return `<pre><code>${highlight(text, { lang: LANGUAGES[lang] })}</code></pre>`;
    },
  },
  walkTokens(token) {
    const isFile = token.type === 'link' && !/^(#|https:)/.test(token.href);
    if (isFile) token.href = `https://github.com/vinhga/select/blob/main/${token.href}`;
  },
});

/** Fills docs.html with the README. */
const docs = {
  name: 'docs',
  transformIndexHtml(page) {
    const readme = readFileSync('README.md', 'utf8');
    const contents = marked
      .lexer(readme)
      .filter(({ type, depth }) => type === 'heading' && depth > 1)
      .map(({ text, depth }) => `<a href="#${idOf(text)}" data-depth="${depth}">${text}</a>`);
    return page
      .replace('<!-- contents -->', () => contents.join(''))
      .replace('<!-- README -->', () => marked.parse(readme).replaceAll('src="images/', 'src="./'));
  },
};

export default defineConfig({
  plugins: [docs],
  publicDir: '../images',
  build: {
    rolldownOptions: { input: ['index', 'docs', 'macos'].map((name) => `${import.meta.dirname}/${name}.html`) },
  },
});
