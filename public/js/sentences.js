// Pure sentence splitter: text in, sentence pieces out. No access to the page.
// Each piece is { text, start, end }, where text === input.slice(start, end).
// No words are changed: only the spaces between sentences are left out.
// Rules: specs/02-03-timestamps-speakers-numbers/requirements.md R21-R24.

// Words that end with a full stop but don't end a sentence (R22). Compared in
// lower case, without the final full stop. Edit this list to add more.
export const ABBREVIATIONS = new Set([
  'mr', 'mrs', 'ms', 'dr', 'prof', 'st', 'vs', 'etc', 'e.g', 'i.e', 'approx', 'ext',
  'ltd', 'inc',
  'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec',
]);

// A sentence ends with one or more of . ! ? … plus any closing quotes or brackets.
const ENDING = /[.!?…]+["'”’)\]]*/gu;

// What may start the next sentence: a capital, a letter from a script without
// capitals, a digit, a currency sign, or an opening quote or bracket.
const STARTS_SENTENCE = /[\p{Lu}\p{Lo}\p{N}\p{Sc}"'“‘(\[]/u;

const SPACE = /\s/u;

function wordBefore(text, index) {
  let start = index;
  while (start > 0 && !SPACE.test(text[start - 1])) start -= 1;
  return text.slice(start, index).replace(/^["'“‘(\[]+/u, '');
}

// True if the full stop at `index` belongs to an abbreviation or an initial.
function isAbbreviation(text, index, nextChar) {
  const word = wordBefore(text, index);
  if (ABBREVIATIONS.has(word.toLowerCase())) return true;
  if (/^\p{Lu}$/u.test(word)) return true; // a single initial: "J. Smith"
  if (word.toLowerCase() === 'no' && /\p{N}/u.test(nextChar)) return true; // "No. 5"
  return false;
}

export function splitSentences(text) {
  const pieces = [];
  let start = 0;
  while (start < text.length && SPACE.test(text[start])) start += 1;
  if (start === text.length) return pieces;

  for (const match of text.matchAll(ENDING)) {
    const end = match.index + match[0].length;
    if (match.index < start) continue;
    if (end >= text.length || !SPACE.test(text[end])) continue;

    let next = end;
    while (next < text.length && SPACE.test(text[next])) next += 1;
    if (next === text.length) continue;
    if (!STARTS_SENTENCE.test(text[next])) continue;
    if (match[0].startsWith('.') && /^\.["'”’)\]]*$/u.test(match[0]) &&
        isAbbreviation(text, match.index, text[next])) continue;

    pieces.push({ text: text.slice(start, end), start, end });
    start = next;
  }

  let end = text.length;
  while (end > start && SPACE.test(text[end - 1])) end -= 1;
  pieces.push({ text: text.slice(start, end), start, end });
  return pieces;
}
