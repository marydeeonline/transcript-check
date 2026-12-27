// Pure transcript reader: text in, { details, lines } out. No access to the page.
// Picks out export details, headings, timestamps and speakers, then splits the
// speech into sentences. Each sentence is one Line:
//   Line { index, spoken, speaker, timestamp, pastedLine }
// Rules: specs/02-03-timestamps-speakers-numbers/requirements.md, Part A.
import { splitSentences } from './sentences.js';
import {
  GENERIC_LABELS, GENERIC_LABELS_WITH_NUMBER, SMALL_NAME_WORDS,
  NEVER_SPEAKER_LABELS, NEVER_SPEAKER_FIRST_WORDS,
} from './speaker-words.js';

// The Google Meet note, exactly as Google Meet writes it (R1).
export const COMPUTER_GENERATED_NOTE =
  'This editable transcript was computer generated and might contain errors. ' +
  'People can also change the text after it was created.';

const CLOSING_LINE = /^(Meeting|Transcription) ended after \d{1,2}:\d{2}(:\d{2})?(\s.*)?$/u;
const TITLE_LINE = / - Transcript$/u;
const SPACE = /\s/u;

// ---------- Timestamps (R4-R6) ----------

const TIME = /(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?(?:[.,]\d{1,3})?(?!\d)(?!:\d)/uy;
const RANGE_JOIN = /\s*(?:-->|–|-)\s*/uy;
const CLOSE = { '[': ']', '(': ')' };

function timeAt(text, i) {
  TIME.lastIndex = i;
  const m = TIME.exec(text);
  if (!m) return null;
  const later = m[3] === undefined ? [m[2]] : [m[2], m[3]];
  if (later.some((part) => Number(part) >= 60)) return null;
  return { value: m[0], end: i + m[0].length };
}

// A timestamp at position i: a time or a time range, perhaps in brackets.
// Returns { value, end }, where value is the start time as written.
export function timestampAt(text, i) {
  const open = text[i];
  const close = CLOSE[open];
  const start = timeAt(text, close ? i + 1 : i);
  if (!start) return null;
  let end = start.end;
  RANGE_JOIN.lastIndex = end;
  const join = RANGE_JOIN.exec(text);
  if (join) {
    const finish = timeAt(text, end + join[0].length);
    if (finish) end = finish.end;
  }
  if (close) {
    if (text[end] !== close) return null;
    end += 1;
  }
  return { value: start.value, end };
}

// The whole of `text` is one timestamp.
const wholeTimestamp = (text) => {
  const stamp = timestampAt(text, 0);
  return stamp && stamp.end === text.length ? stamp.value : null;
};

// ---------- Speaker names (R9-R13) ----------

const NAME_WORD = /^(?:[\p{Lu}\p{Lo}][\p{L}\p{M}'’-]*|\p{Lu}\.)$/u;

export function looksLikeName(label) {
  const text = label.trim();
  if (text === '' || text.length > 40) return false;
  const lower = text.toLowerCase();
  if (GENERIC_LABELS.has(lower)) return true;
  const generic = lower.match(/^(\p{L}+) \d{1,3}$/u);
  if (generic && GENERIC_LABELS_WITH_NUMBER.has(generic[1])) return true;

  // A short note in round brackets after the name: "Sarah Jones (Guest)".
  const name = text.replace(/\s*\([\p{L}\p{M} '’-]{1,20}\)$/u, '');
  if (/\d/u.test(name)) return false;
  const words = name.split(/\s+/u);
  if (words.length > 4) return false;
  if (NEVER_SPEAKER_LABELS.has(name.toLowerCase())) return false;
  if (NEVER_SPEAKER_FIRST_WORDS.has(words[0].toLowerCase().replace(/[’']s$/u, ''))) return false;
  let realWords = 0;
  for (const word of words) {
    if (SMALL_NAME_WORDS.has(word)) continue;
    if (!NAME_WORD.test(word)) return false;
    realWords += 1;
  }
  return realWords > 0;
}

// ---------- One pasted line ----------

// What a pasted line is. Kinds:
//   time-heading  { timestamp }            a time on its own line
//   heading       { speaker, timestamp }   speaker and time on their own line
//   name-heading  { speaker }              "Sarah Jones:" on its own line
//   name-only     { speaker }              a name on its own (a heading only after a time heading)
//   speech        { speaker, timestamp, spoken, needsTimeCount }
function classify(text) {
  const time = wholeTimestamp(text);
  if (time) return { kind: 'time-heading', timestamp: time, needsTimeCount: true };

  // Timestamp first: L1 "[00:14:32] Sarah Jones: speech", heading "00:14:32 Sarah Jones", L4.
  const lead = timestampAt(text, 0);
  if (lead && (lead.end === text.length || SPACE.test(text[lead.end]))) {
    const rest = text.slice(lead.end).trimStart();
    const labelled = withLabel(rest);
    if (labelled) return { kind: 'speech', timestamp: lead.value, ...labelled };
    if (looksLikeName(rest)) return { kind: 'heading', speaker: rest, timestamp: lead.value };
    return { kind: 'speech', speaker: null, timestamp: lead.value, spoken: rest, needsTimeCount: true };
  }

  // "[Sarah Jones] 10:14:32" (Zoom saved transcript).
  const bracketed = text.match(/^\[([^\]]+)\]\s+(.+)$/u);
  if (bracketed && looksLikeName(bracketed[1]) && wholeTimestamp(bracketed[2])) {
    return { kind: 'heading', speaker: bracketed[1], timestamp: wholeTimestamp(bracketed[2]) };
  }

  // Name then timestamp: heading "Sarah Jones   0:03", or L2 "Sarah Jones 00:14:32: speech".
  for (let i = 1; i < Math.min(text.length, 60); i += 1) {
    if (!SPACE.test(text[i - 1]) || SPACE.test(text[i])) continue;
    const stamp = timestampAt(text, i);
    if (!stamp) continue;
    const name = text.slice(0, i).trim();
    if (!looksLikeName(name)) break;
    if (stamp.end === text.length) return { kind: 'heading', speaker: name, timestamp: stamp.value };
    if (text[stamp.end] === ':') {
      const spoken = text.slice(stamp.end + 1).trimStart();
      if (spoken === '') return { kind: 'heading', speaker: name, timestamp: stamp.value };
      return { kind: 'speech', speaker: name, timestamp: stamp.value, spoken };
    }
    break;
  }

  const labelled = withLabel(text);
  if (labelled) return { kind: 'speech', timestamp: null, ...labelled };

  const nameColon = text.match(/^(.+):$/u);
  if (nameColon && looksLikeName(nameColon[1])) return { kind: 'name-heading', speaker: nameColon[1] };

  if (looksLikeName(text)) return { kind: 'name-only', speaker: text, spoken: text };
  return { kind: 'speech', speaker: null, timestamp: null, spoken: text };
}

// "Sarah Jones: speech" -> { speaker, spoken }, or null.
function withLabel(text) {
  const colon = text.indexOf(':');
  if (colon < 1 || colon > 60) return null;
  if (colon + 1 < text.length && !SPACE.test(text[colon + 1])) return null;
  const speaker = text.slice(0, colon);
  if (speaker !== speaker.trim() || !looksLikeName(speaker)) return null;
  const spoken = text.slice(colon + 1).trimStart();
  if (spoken === '') return null;
  return { speaker, spoken };
}

// ---------- The whole transcript ----------

function pickOutDetails(entries) {
  const details = { attendees: [], other: [] };
  let first = 0;
  let last = entries.length - 1;
  let hasTitle = false;

  if (entries[first] && TITLE_LINE.test(entries[first].text)) {
    details.other.push(entries[first].text);
    hasTitle = true;
    first += 1;
  }
  if (entries[first]?.text === 'Attendees') {
    const end = entries.findIndex((e, i) => i > first && e.text === 'Transcript');
    if (end !== -1) {
      details.other.push('Attendees');
      details.attendees = entries.slice(first + 1, end).map((e) => e.text);
      details.other.push('Transcript');
      first = end + 1;
    }
  }
  if (entries[first]?.text === 'WEBVTT') first += 1;

  const tail = [];
  let closing = false;
  while (last >= first) {
    const text = entries[last].text;
    if (text === COMPUTER_GENERATED_NOTE) tail.unshift(text);
    else if (!closing && CLOSING_LINE.test(text)) { tail.unshift(text); closing = true; }
    else break;
    last -= 1;
  }
  details.other.push(...tail);
  return { details, body: entries.slice(first, last + 1), hasTitle };
}

export function parseTranscript(text) {
  const entries = [];
  text.split(/\r\n|\r|\n/).forEach((raw, i) => {
    const trimmed = raw.trim();
    if (trimmed !== '') entries.push({ text: trimmed, pastedLine: i + 1 });
  });

  const { details, body, hasTitle } = pickOutDetails(entries);
  const kinds = body.map((entry) => classify(entry.text));

  // R8: a time at the start of a line with no speaker only counts when at least two
  // other lines also start with a timestamp.
  const startsWithTime = body.filter((entry) => timestampAt(entry.text, 0)).length;
  const timesCount = startsWithTime >= 3;

  const lines = [];
  let heading = null;

  const addItem = (spoken, speaker, timestamp, pastedLine) => {
    const pieces = spoken === '' ? [{ text: '' }] : splitSentences(spoken);
    for (const piece of pieces) {
      lines.push({ index: lines.length, spoken: piece.text, speaker, timestamp, pastedLine });
    }
  };
  const closeHeading = () => {
    if (heading && !heading.used) addItem('', heading.speaker, heading.timestamp, heading.pastedLine);
    heading = null;
  };

  body.forEach((entry, i) => {
    let kind = kinds[i];
    const next = kinds[i + 1];
    const previous = i > 0 ? kinds[i - 1] : null;

    // Block numbers (R18): digits only, straight before a time heading.
    if (/^\d+$/u.test(entry.text) && next?.kind === 'time-heading') return;

    // A time with no speaker at the start of a line (R8, with the Google Meet exception).
    if (kind.needsTimeCount && !timesCount) {
      const meetTime = kind.kind === 'time-heading' && hasTitle && next?.kind === 'speech' && next.speaker;
      if (!meetTime) kind = { kind: 'speech', speaker: null, timestamp: null, spoken: entry.text };
    }

    switch (kind.kind) {
      case 'time-heading':
        closeHeading();
        heading = { speaker: null, timestamp: kind.timestamp, pastedLine: entry.pastedLine, used: false, open: true };
        return;
      case 'heading':
        closeHeading();
        heading = { speaker: kind.speaker, timestamp: kind.timestamp, pastedLine: entry.pastedLine, used: false };
        return;
      case 'name-heading':
      case 'name-only':
        // Straight after a time heading, a name (with or without a colon) completes it (T2, H4).
        if (heading?.open && !heading.used && !heading.speaker && previous?.kind === 'time-heading') {
          heading.speaker = kind.speaker;
          heading.open = false;
          return;
        }
        if (kind.kind === 'name-heading') {
          closeHeading();
          heading = { speaker: kind.speaker, timestamp: null, pastedLine: entry.pastedLine, used: false };
          return;
        }
        kind = { kind: 'speech', speaker: null, timestamp: null, spoken: entry.text };
        break;
      default:
        break;
    }

    // Speech: its own speaker and time first, then the heading's (R15). No heading,
    // no carrying down (R17).
    const speaker = kind.speaker ?? heading?.speaker ?? null;
    const timestamp = kind.timestamp ?? heading?.timestamp ?? null;
    if (heading) { heading.used = true; heading.open = false; }
    addItem(kind.spoken, speaker, timestamp, entry.pastedLine);
  });
  closeHeading();

  return { details, lines };
}
