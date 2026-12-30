/** Without case or accents: "São Paulo" becomes "sao paulo". */
const simplify = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('đ', 'd');

export const includesText = (text: string, part: string) => simplify(text).includes(simplify(part.trim()));

export const startsWithText = (text: string, start: string) => simplify(text).startsWith(simplify(start));
