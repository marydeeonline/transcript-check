// The wording of every number flag, in one place. Rules: requirements.md R38-R45.

// What kind of thing it is (R38).
export const OPENINGS = {
  number: 'Numbers are easily misheard, and a wrong number still reads naturally.',
  date: 'Dates are easily misheard, and a wrong date still reads naturally.',
  time: 'Times are easily misheard, and a wrong time still reads naturally.',
  day: 'Days of the week can be misheard.',
  'tuesday-thursday': 'Tuesday and Thursday sound alike.',
  code: 'A digit may be missing, especially if someone said \'double\' or \'triple\'.',
  broken: 'This number looks broken: a digit may be missing.',
};

// What to check, at the end (R40).
const CHECKS = {
  number: 'Check the figure.',
  code: 'Check the number.',
  broken: 'Check the figure.',
  date: 'Check the date.',
  time: 'Check the time.',
  day: 'Check the day.',
  'tuesday-thursday': 'Check which was said.',
};
const CHECK_PAIR = 'Check which was said.';

const capitalise = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// ["forty/fourteen", "fifty/fifteen"] -> "Forty and fourteen sound alike, and so do fifty and fifteen"
// (no full stop). With also: "Forty and fourteen also sound alike, and so do …".
function pairPhrase(pairs, also = false) {
  const parts = pairs.map((pair) => pair.split('/').join(' and '));
  const first = `${capitalise(parts[0])} ${also ? 'also ' : ''}sound alike`;
  return parts.length === 1 ? first : `${first}, and so do ${parts.slice(1).join(', and ')}`;
}
export const pairSentence = (pairs) => `${pairPhrase(pairs)}.`;

// Build the whole reason (R38-R42).
export function buildReason({ kind, pairs, alternative }) {
  // A price with no decimal point: the other reading comes first (R42).
  if (alternative !== undefined) {
    const sentences = [`This could be ${alternative}, with the decimal point missing.`];
    if (pairs.length) sentences.push(`${pairPhrase(pairs, true)}.`);
    sentences.push(CHECK_PAIR);
    return sentences.join(' ');
  }
  // A code: kept short (R43a).
  if (kind === 'code') {
    if (pairs.length) return `${pairPhrase(pairs)}, and a digit may be missing. ${CHECKS.code}`;
    return `${OPENINGS.code} ${CHECKS.code}`;
  }
  if (pairs.length) return `${pairSentence(pairs)} ${CHECK_PAIR}`;
  return `${OPENINGS[kind]} ${CHECKS[kind]}`;
}

// Where to check (R44, R45).
const QUOTE_WORDS = 6;

export function buildPointer({ spoken, speaker, timestamp }) {
  const words = spoken.split(/\s+/u).filter(Boolean);
  const quote = words.slice(0, QUOTE_WORDS).join(' ') + (words.length > QUOTE_WORDS ? '…' : '');
  const sentence = `the sentence starting "${quote}"`;
  if (timestamp && speaker) return `Listen from ${timestamp} for ${sentence}, or ask ${speaker}.`;
  if (timestamp) return `Listen from ${timestamp} for ${sentence}.`;
  if (speaker) return `Ask ${speaker}, or find ${sentence} in the recording.`;
  return `Find ${sentence} in the recording.`;
}
