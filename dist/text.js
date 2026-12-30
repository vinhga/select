/** Without case or accents: "São Paulo" becomes "sao paulo". */
const simplify = (text) => text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('đ', 'd');
export const includesText = (text, part) => simplify(text).includes(simplify(part.trim()));
export const startsWithText = (text, start) => simplify(text).startsWith(simplify(start));
