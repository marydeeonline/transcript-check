// Pure number rule: Line[] in, Flag[] out. No access to the page.
// Flags every number and date in the spoken text, with a plain-language reason.
// Rules: specs/02-03-timestamps-speakers-numbers/requirements.md, Part B.
import {
  NUMBER_WORDS, SCALE_WORDS, A_WORDS, UNIT_WORDS, ORDINAL_WORDS, CARDINAL_NAMES, ORDINAL_NAMES,
  NOT_NUMBERS, DAY_NAMES, MONTH_NAMES, MONTHS_NEEDING_CAPITAL, MONTHS_NOT_AT_START,
  CODE_WORDS, PRICE_WORDS, CURRENCY_SIGNS,
} from './number-words.js';
import { buildReason, buildPointer } from './reasons.js';

// ---------- Patterns ----------

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
const words = (list) => [...list].sort((a, b) => b.length - a.length).map((w) => escape(w).replace(/ /gu, '\\s+')).join('|');

const CUR = `[${CURRENCY_SIGNS}]`;
const NUMBER_WORD = words([...NUMBER_WORDS.keys()]);
const MONTH = words(MONTH_NAMES);

// Ordinal words that can be a day of the month: first ... thirty-first.
const DAY_ORDINALS = [...ORDINAL_WORDS].filter(([, v]) => v !== null && v <= 20).map(([w]) => w);
for (const unit of ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth']) {
  DAY_ORDINALS.push(`twenty-${unit}`);
}
DAY_ORDINALS.push('thirtieth', 'thirty-first');
const DAY_NUMBER = `(?:\\d{1,2}(?:st|nd|rd|th)?|${words(DAY_ORDINALS)})`;

const NOT_NUMBER = new RegExp(`\\b(?:${words(NOT_NUMBERS)})\\b(?!\\s+(?:hundred|thousand|million|billion|point)\\b)`, 'giu');
const DATE_DAY_MONTH = new RegExp(`\\b(${DAY_NUMBER})(?:\\s+of)?\\s+(${MONTH})\\b(?:,?\\s+\\d{4}\\b)?`, 'giu');
const DATE_MONTH_DAY = new RegExp(`\\b(${MONTH})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s+\\d{4}\\b)?`, 'giu');
const DATE_NUMERIC = [
  { re: /(?<![\d/.])(\d{1,2})\/(\d{1,2})(?:\/(?:\d{4}|\d{2}))?(?![\d/])/gu, day: 1, month: 2 },
  { re: /(?<![\d-])\d{4}-(\d{1,2})-(\d{1,2})(?![\d-])/gu, day: 2, month: 1 },
  { re: /(?<![\d.])(\d{1,2})\.(\d{1,2})\.(?:\d{4}|\d{2})(?![\d.])/gu, day: 1, month: 2 },
];
const AM_PM = '(?:am|pm|a\\.m\\.|p\\.m\\.)';
const TIME_COLON = new RegExp(`(?<![\\d:.,${CURRENCY_SIGNS}])(\\d{1,2}):(\\d{2})(?:\\s?${AM_PM})?(?![\\d:])`, 'giu');
const TIME_AM_PM = new RegExp(`(?<![\\d.:,${CURRENCY_SIGNS}])(\\d{1,2})(?:[.:](\\d{2}))?\\s?${AM_PM}(?![\\p{L}])`, 'giu');
const TIME_OCLOCK = new RegExp(`\\b(${NUMBER_WORD}|\\d{1,2})\\s+o['’]clock\\b`, 'giu');
const DOUBLE = new RegExp(`\\b(?:double|triple)\\s+(?:${NUMBER_WORD}|\\d+)\\b`, 'giu');
const CODE_LIKE = /(?<![\p{L}\p{N}])(?:\p{L}+-?\d[\p{L}\p{N}]*|\d+\p{Lu}{1,3})(?![\p{L}\p{N}])/gu;
const FIGURE = new RegExp(
  `(?:(?<![\\p{N}.,])${CUR}(?:\\d(?:[\\d,]*\\d)?(?:\\.\\d+)?|[,.]\\d+)` +
  `|(?<![\\p{L}\\p{N}.,${CURRENCY_SIGNS}])(?:\\d(?:[\\d,]*\\d)?(?:\\.\\d+)?|,\\d+))` +
  '(?:%|k|m|bn|st|nd|rd|th)?(?![\\p{L}\\p{N}])', 'giu');
const WORD = /\p{L}+(?:[-'’]\p{L}+)*/gu;
const DAY = new RegExp(`\\b(${words(DAY_NAMES)})s?\\b`, 'giu');
const MONTH_ALONE = new RegExp(`\\b(${MONTH})\\b`, 'giu');
const CODE_BEFORE = new RegExp(`\\b(?:${words(CODE_WORDS)})\\.?\\s+$`, 'iu');
const MONEY = new RegExp(`${CUR}|\\b(?:${words(PRICE_WORDS)})\\b`, 'iu');
const CURRENCY_SIGN = new RegExp(CUR, 'gu');

// ---------- Reading numbers aloud (R41) ----------

const teenOrTen = (v) => (v >= 13 && v <= 19) || (v >= 30 && v <= 90 && v % 10 === 0);
const partner = (v) => (v < 20 ? (v - 10) * 10 : v / 10 + 10);
const cardinalPair = (v) => `${CARDINAL_NAMES.get(v)}/${CARDINAL_NAMES.get(partner(v))}`;
const ordinalPair = (v) => `${ORDINAL_NAMES.get(v)}/${ORDINAL_NAMES.get(partner(v))}`;
const unique = (list) => [...new Set(list)];

// The -teen and -ty values heard when a whole number (digits only) is said aloud.
function valuesInDigits(digits) {
  if (digits.length > 1 && digits[0] === '0') return []; // read digit by digit
  const found = [];
  for (let end = digits.length; end >= 2; end -= 3) {
    const group = digits.slice(Math.max(0, end - 3), end);
    const lastTwo = Number(group.slice(-2));
    if (teenOrTen(lastTwo)) found.push({ at: end - 2, value: lastTwo });
  }
  if (digits.length === 4) { // also read in pairs: "fourteen fifty", "thirteen hundred"
    const n = Number(digits);
    if (n < 2000 || n > 2009) {
      const first = Number(digits.slice(0, 2));
      const second = Number(digits.slice(2));
      if (teenOrTen(first)) found.push({ at: 0, value: first });
      if (second >= 10 && teenOrTen(second)) found.push({ at: 2, value: second });
    }
  }
  return unique(found.sort((a, b) => a.at - b.at).map((f) => f.value));
}

// Split a figure such as "£4050", "£13.50", "15k" or "13th" into its parts.
function readFigure(text) {
  const m = text.match(new RegExp(`^(${CUR})?([\\d,.]*)(%|k|m|bn|st|nd|rd|th)?$`, 'iu'));
  const [, sign = '', body, suffix = ''] = m;
  const [whole, decimals] = body.split('.');
  return { sign, body, whole, decimals, suffix: suffix.toLowerCase(), digits: whole.replace(/,/gu, '') };
}

// R43b: broken numbers.
function isBroken({ sign, body, whole }) {
  if (sign && /^[,.]/u.test(body)) return true;
  if (/^,/u.test(body)) return true;
  if (!whole.includes(',')) return false;
  const groups = whole.split(',');
  if (groups.some((g) => g === '')) return true;
  const rest = groups.slice(1);
  if (rest.every((g) => g.length === 3) && groups[0].length <= 3) return false;
  // Indian-style groups: 1,50,000
  const last = rest.at(-1);
  if (last.length === 3 && rest.slice(0, -1).every((g) => g.length === 2) && groups[0].length <= 2) return false;
  return true;
}

function figurePairs(figure) {
  const values = valuesInDigits(figure.digits);
  if (figure.sign && figure.decimals?.length === 2 && teenOrTen(Number(figure.decimals))) {
    values.push(Number(figure.decimals)); // pence or cents: "thirteen fifty"
  }
  return unique(values).map(cardinalPair);
}

// ---------- Finding numbers in one sentence ----------

function finder(spoken) {
  const taken = [];
  const found = [];
  const free = (start, end) => !taken.some((t) => start < t.end && t.start < end);
  const take = (start, end) => taken.push({ start, end });
  const add = (start, end, details) => { take(start, end); found.push({ start, end, ...details }); };
  return { taken, found, free, take, add };
}

function ordinalValue(text) {
  const lower = text.toLowerCase();
  const digits = lower.match(/^(\d+)/u);
  if (digits) return Number(digits[1]);
  if (ORDINAL_WORDS.has(lower)) return ORDINAL_WORDS.get(lower);
  const [tens, unit] = lower.split('-');
  return (NUMBER_WORDS.get(tens) ?? 0) + (ORDINAL_WORDS.get(unit) ?? 0);
}

// The 13th and the 30th always get the pair; other days of the month don't (R40).
const datePairs = (day) => (day === 13 || day === 30 ? [ordinalPair(day)] : []);

// "the 14th." / "the 14th of" on its own is a day of the month (R40).
const isDayOfMonth = (spoken, start, end, value) => value >= 1 && value <= 31 &&
  /\bthe\s+$/iu.test(spoken.slice(0, start)) && /^(?:\s*[.,;:!?)]|\s*$|\s+of\b)/iu.test(spoken.slice(end));

const capitalised = (text) => text[0] === text[0].toUpperCase() && text[0] !== text[0].toLowerCase();

function findInSentence(spoken) {
  const f = finder(spoken);
  const each = (re, fn) => { for (const m of spoken.matchAll(re)) fn(m, m.index, m.index + m[0].length); };

  // Words that aren't used as numbers (R35): never flagged.
  each(NOT_NUMBER, (m, start, end) => f.take(start, end));

  // Dates with a month (R34, R40). A month that needs a capital must have one.
  const monthOk = (month) => !MONTHS_NEEDING_CAPITAL.has(month.toLowerCase()) || capitalised(month);
  each(DATE_DAY_MONTH, (m, start, end) => {
    const day = ordinalValue(m[1]);
    if (day < 1 || day > 31 || !monthOk(m[2]) || !f.free(start, end)) return;
    f.add(start, end, { kind: 'date', pairs: datePairs(day) });
  });
  each(DATE_MONTH_DAY, (m, start, end) => {
    const day = Number(m[2]);
    if (day < 1 || day > 31 || !monthOk(m[1]) || !f.free(start, end)) return;
    f.add(start, end, { kind: 'date', pairs: datePairs(day) });
  });
  for (const { re, day, month } of DATE_NUMERIC) {
    each(re, (m, start, end) => {
      const d = Number(m[day]);
      const mo = Number(m[month]);
      if (d < 1 || d > 31 || mo < 1 || mo > 12 || !f.free(start, end)) return;
      f.add(start, end, { kind: 'date', pairs: datePairs(d) });
    });
  }

  // Times said in the speech (R34).
  const timePairs = (hour, minutes) => {
    const pairs = [];
    if (hour >= 13 && hour <= 19) pairs.push(cardinalPair(hour));
    if (minutes !== undefined && teenOrTen(minutes)) pairs.push(cardinalPair(minutes));
    return pairs;
  };
  each(TIME_COLON, (m, start, end) => {
    const hour = Number(m[1]);
    const minutes = Number(m[2]);
    if (hour > 24 || minutes >= 60 || !f.free(start, end)) return;
    f.add(start, end, { kind: 'time', pairs: timePairs(hour, minutes) });
  });
  each(TIME_AM_PM, (m, start, end) => {
    if (!f.free(start, end)) return;
    f.add(start, end, { kind: 'time', pairs: timePairs(Number(m[1]), m[2] === undefined ? undefined : Number(m[2])) });
  });
  each(TIME_OCLOCK, (m, start, end) => {
    if (!f.free(start, end)) return;
    const hour = /\d/u.test(m[1]) ? Number(m[1]) : NUMBER_WORDS.get(m[1].toLowerCase());
    f.add(start, end, { kind: 'time', pairs: timePairs(hour) });
  });

  // "double five", "triple seven" (R33).
  each(DOUBLE, (m, start, end) => { if (f.free(start, end)) f.add(start, end, { kind: 'number', pairs: [] }); });

  // Figures inside words: Q3, Covid-19 (R31).
  each(CODE_LIKE, (m, start, end) => { if (f.free(start, end)) f.add(start, end, { kind: 'number', pairs: [] }); });

  // Figures, number words and ordinal words, joined into whole numbers (R31-R33, R37).
  const units = [];
  each(FIGURE, (m, start, end) => { if (f.free(start, end)) units.push({ type: 'figure', start, end, text: m[0] }); });
  each(WORD, (m, start, end) => {
    if (!f.free(start, end)) return;
    const parts = m[0].toLowerCase().split('-');
    if (parts.every((p) => NUMBER_WORDS.has(p))) units.push({ type: 'word', start, end, parts });
    else if (parts.length === 1 && ORDINAL_WORDS.has(parts[0])) units.push({ type: 'ordinal', start, end, parts });
    else if (parts.length === 2 && NUMBER_WORDS.has(parts[0]) && ORDINAL_WORDS.has(parts[1])) {
      units.push({ type: 'ordinal', start, end, parts });
    }
  });
  units.sort((a, b) => a.start - b.start);

  const joins = (prev, next) => {
    const gap = spoken.slice(prev.end, next.start);
    const first = next.parts?.[0];
    if (/^[\s-]+$/u.test(gap)) {
      if (prev.type === 'word' && next.type === 'word') return true;
      if (prev.type === 'figure' && next.type === 'word') {
        return !/[a-z%]$/iu.test(prev.text) && (SCALE_WORDS.has(first) || first === 'dozen');
      }
      if (prev.type === 'ordinal' && next.type === 'word') return first === 'quarter' || first === 'half';
      return false;
    }
    if (/^\s+and\s+$/iu.test(gap)) return prev.type === 'word' && SCALE_WORDS.has(prev.parts.at(-1)) && next.type === 'word';
    if (/^\s+and\s+a\s+$/iu.test(gap)) return next.type === 'word' && (first === 'half' || first === 'quarter');
    return false;
  };

  const groups = [];
  for (const unit of units) {
    const group = groups.at(-1);
    if (group && joins(group.at(-1), unit)) group.push(unit);
    else groups.push([unit]);
  }

  for (const group of groups) {
    let start = group[0].start;
    const end = group.at(-1).end;
    if (group[0].type === 'word' && A_WORDS.has(group[0].parts[0])) {
      const a = spoken.slice(0, start).match(/(?:^|(?<=\s))a\s+$/iu);
      if (a) start -= a[0].length;
    }
    f.add(start, end, describeGroup(spoken, group, start, end));
  }

  // Day names and month names on their own (R34).
  each(DAY, (m, start, end) => {
    if (!f.free(start, end)) return;
    const day = m[1].toLowerCase();
    f.add(start, end, { kind: day === 'tuesday' || day === 'thursday' ? 'tuesday-thursday' : 'day', pairs: [] });
  });
  each(MONTH_ALONE, (m, start, end) => {
    if (!f.free(start, end)) return;
    const month = m[1].toLowerCase();
    if (MONTHS_NEEDING_CAPITAL.has(month) && !capitalised(m[1])) return;
    if (MONTHS_NOT_AT_START.has(month) && /^["'“‘(\s]*$/u.test(spoken.slice(0, start))) return;
    f.add(start, end, { kind: 'date', pairs: [] });
  });

  return f.found.sort((a, b) => a.start - b.start);
}

// Kind and pairs for one whole number made of figures and words.
function describeGroup(spoken, group, start, end) {
  const code = CODE_BEFORE.test(spoken.slice(0, start));
  const single = group.length === 1 ? group[0] : null;

  if (single?.type === 'figure') {
    const figure = readFigure(single.text);
    if (isBroken(figure)) return { kind: 'broken', pairs: [] };
    if (['st', 'nd', 'rd', 'th'].includes(figure.suffix)) return describeOrdinal(spoken, start, end, Number(figure.digits));
    return { kind: code ? 'code' : 'number', pairs: figurePairs(figure), figure, code };
  }
  if (single?.type === 'ordinal') return describeOrdinal(spoken, start, end, ordinalValue(spoken.slice(start, end)));

  // Number words (and figures with scale words): "forty-two", "30 thousand".
  const pairs = [];
  const tokens = group.flatMap((u) => (u.type === 'figure' ? [{ figure: readFigure(u.text) }] : u.parts));
  tokens.forEach((token, i) => {
    if (typeof token !== 'string') { pairs.push(...figurePairs(token.figure)); return; }
    const value = NUMBER_WORDS.get(token);
    if (value >= 13 && value <= 19) pairs.push(cardinalPair(value));
    if (value >= 30 && value <= 90 && !UNIT_WORDS.includes(tokens[i + 1])) pairs.push(cardinalPair(value));
  });
  return { kind: code ? 'code' : 'number', pairs: unique(pairs) };
}

function describeOrdinal(spoken, start, end, value) {
  if (isDayOfMonth(spoken, start, end, value)) return { kind: 'date', pairs: datePairs(value) };
  return { kind: 'number', pairs: teenOrTen(value) ? [ordinalPair(value)] : [] };
}

// ---------- Prices with no decimal point (R42) ----------

function decimalReading(found, line, previous) {
  const { figure, code } = found;
  if (!figure || code || figure.suffix || figure.decimals !== undefined || figure.whole.includes(',')) return undefined;
  const { digits } = figure;
  if (digits.length < 3 || digits.length > 4 || digits[0] === '0' || digits.endsWith('00')) return undefined;

  let sign = figure.sign;
  if (!sign) {
    const nearby = [line.spoken, previous?.spoken ?? ''];
    if (!nearby.some((text) => MONEY.test(text))) return undefined;
    const n = Number(digits);
    if (n >= 1900 && n <= 2099) return undefined; // a year
    const here = [...line.spoken.matchAll(CURRENCY_SIGN)]
      .sort((a, b) => Math.abs(a.index - found.start) - Math.abs(b.index - found.start));
    const before = [...(previous?.spoken ?? '').matchAll(CURRENCY_SIGN)];
    sign = here[0]?.[0] ?? before.at(-1)?.[0] ?? '';
  }
  return `${sign}${digits.slice(0, -2)}.${digits.slice(-2)}`;
}

// ---------- The rule ----------

export function flagNumbers(lines) {
  const flags = [];
  lines.forEach((line, i) => {
    if (!line.spoken) return;
    const pointer = buildPointer(line);
    for (const found of findInSentence(line.spoken)) {
      const alternative = decimalReading(found, line, lines[i - 1]);
      const flag = {
        lineIndex: line.index,
        type: 'number',
        // Broken numbers and prices that may have lost a decimal point look wrong;
        // everything else is worth checking (R52, R53).
        level: found.kind === 'broken' || alternative !== undefined ? 'looks-wrong' : 'worth-checking',
        kind: found.kind,
        pairs: found.pairs,
        excerpt: line.spoken.slice(found.start, found.end),
        start: found.start,
        end: found.end,
        reason: buildReason({ kind: found.kind, pairs: found.pairs, alternative }),
        pointer,
        timestamp: line.timestamp,
        speaker: line.speaker,
        source: 'rules',
      };
      if (alternative !== undefined) flag.alternative = alternative;
      flags.push(flag);
    }
  });
  return flags;
}
