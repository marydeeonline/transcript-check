// Word lists for the number rule. Edit these lists to change what is flagged.
// Rules: specs/02-03-timestamps-speakers-numbers/requirements.md, Part B.

export const UNIT_WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

// Number words and their values (R32). Words with no single value are null.
export const NUMBER_WORDS = new Map([
  ['zero', 0], ['nought', 0], ['nil', 0],
  ...UNIT_WORDS.map((w, i) => [w, i + 1]),
  ['ten', 10], ['eleven', 11], ['twelve', 12], ['thirteen', 13], ['fourteen', 14], ['fifteen', 15],
  ['sixteen', 16], ['seventeen', 17], ['eighteen', 18], ['nineteen', 19],
  ['twenty', 20], ['thirty', 30], ['forty', 40], ['fifty', 50], ['sixty', 60], ['seventy', 70],
  ['eighty', 80], ['ninety', 90],
  ['hundred', null], ['thousand', null], ['million', null], ['billion', null], ['trillion', null],
  ['dozen', null], ['half', null], ['quarter', null], ['twice', null],
]);
export const SCALE_WORDS = new Set(['hundred', 'thousand', 'million', 'billion', 'trillion']);
// Words that can follow "a" in a number ("a thousand", "a dozen", "two and a half").
export const A_WORDS = new Set([...SCALE_WORDS, 'dozen', 'half', 'quarter']);

// Ordinal words and their values (R33).
export const ORDINAL_WORDS = new Map([
  ['first', 1], ['second', 2], ['third', 3], ['fourth', 4], ['fifth', 5], ['sixth', 6], ['seventh', 7],
  ['eighth', 8], ['ninth', 9], ['tenth', 10], ['eleventh', 11], ['twelfth', 12], ['thirteenth', 13],
  ['fourteenth', 14], ['fifteenth', 15], ['sixteenth', 16], ['seventeenth', 17], ['eighteenth', 18],
  ['nineteenth', 19], ['twentieth', 20], ['thirtieth', 30], ['fortieth', 40], ['fiftieth', 50],
  ['sixtieth', 60], ['seventieth', 70], ['eightieth', 80], ['ninetieth', 90],
  ['hundredth', null], ['thousandth', null], ['millionth', null],
]);

// Words for the -teen / -ty pairs (R39).
export const CARDINAL_NAMES = new Map([...NUMBER_WORDS].filter(([, v]) => v !== null && v > 0)
  .map(([w, v]) => [v, w]));
export const ORDINAL_NAMES = new Map([...ORDINAL_WORDS].filter(([, v]) => v !== null).map(([w, v]) => [v, w]));

// Phrases where "one", "first" or "second" is not really used as a number (R35).
// Matched as whole words, in any case.
export const NOT_NUMBERS = [
  'no one', 'some one', 'any one', 'every one', 'each one', 'the one', 'this one', 'that one', 'which one',
  'one another', 'one more thing', 'one last thing', 'one other thing', 'one thing',
  'first of all', 'at first', 'just a second', 'wait a second', 'give me a second', 'hang on a second',
];

export const DAY_NAMES = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
export const MONTH_NAMES = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august',
  'september', 'october', 'november', 'december'];
// Months that are also ordinary words: they only count with a capital letter (R34).
export const MONTHS_NEEDING_CAPITAL = new Set(['may', 'march', 'august']);
// Of those, the ones that start ordinary sentences ("May I…"): at the start of a
// sentence they only count next to a day number or year.
export const MONTHS_NOT_AT_START = new Set(['may', 'march']);

// A number straight after one of these words is a code (R43a).
export const CODE_WORDS = ['extension', 'ext', 'room', 'phone', 'number', 'code', 'pin', 'reference', 'ref',
  'account', 'order', 'flight'];

// Words that show money is being talked about (R42a).
export const PRICE_WORDS = ['price', 'prices', 'cost', 'costs', 'costing', 'pay', 'paid', 'fee', 'fees',
  'charge', 'charges', 'charged', 'each', 'pound', 'pounds', 'dollar', 'dollars', 'euro', 'euros', 'pence',
  'quid', 'per person'];

export const CURRENCY_SIGNS = '£$€¥₹';
