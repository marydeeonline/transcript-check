// Page wiring: read the textarea, read the transcript, flag numbers, show it all.
// Transcript text is only ever inserted as text (textContent and text nodes),
// never as HTML.
import { parseTranscript } from './transcript.js';
import { flagNumbers } from './rules/numbers.js';

const EMPTY_MESSAGE = 'Paste a transcript above, then press Check.';

const transcript = document.getElementById('transcript');
const checkButton = document.getElementById('check');
const results = document.getElementById('results');

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const hidden = (text) => el('span', 'visually-hidden', text);

// "From the export": title, attendees, closing line and note, exactly as pasted (R2).
function exportDetails({ attendees, other }) {
  if (other.length === 0) return null;
  const section = el('section', 'details');
  section.setAttribute('aria-labelledby', 'details-heading');
  const heading = el('h2', null, 'From the export');
  heading.id = 'details-heading';
  const list = el('ul');
  for (const text of other) {
    const item = el('li', null, text);
    if (text === 'Attendees' && attendees.length) {
      const names = el('ul');
      for (const name of attendees) names.append(el('li', null, name));
      item.append(names);
    }
    list.append(item);
  }
  section.append(heading, list);
  return section;
}

// Speaker and time, apart from the words (R25, R27).
function meta({ speaker, timestamp }) {
  if (!speaker && !timestamp) return null;
  const box = el('span', 'meta');
  if (speaker) box.append(el('span', 'speaker', speaker));
  if (speaker && timestamp) box.append(hidden(', '));
  if (timestamp) box.append(el('span', 'time', timestamp));
  box.append(hidden(': '));
  return box;
}

// The sentence, with each flagged excerpt in a <mark> (R48).
function spokenText(spoken, flags) {
  const box = el('span', 'spoken');
  let at = 0;
  for (const flag of flags) {
    if (flag.start < at) continue;
    box.append(document.createTextNode(spoken.slice(at, flag.start)));
    box.append(el('mark', null, spoken.slice(flag.start, flag.end)));
    at = flag.end;
  }
  box.append(document.createTextNode(spoken.slice(at)));
  return box;
}

// The marker and the list of flags under a sentence (R47, R49, R51).
function flagList(flags) {
  const box = el('div', 'flags');
  const marker = el('span', 'marker', 'Check');
  marker.append(hidden(`: ${flags.length} ${flags.length === 1 ? 'flag' : 'flags'}`));
  const list = el('ul');
  for (const flag of flags) {
    const item = el('li');
    item.append(el('q', 'excerpt', flag.excerpt), document.createTextNode(` ${flag.reason}`));
    list.append(item);
  }
  const pointer = el('p', 'pointer');
  pointer.append(el('span', 'pointer-label', 'Where to check: '), document.createTextNode(flags[0].pointer));
  box.append(marker, list, pointer);
  return box;
}

function show({ details, lines }) {
  if (lines.length === 0 && details.other.length === 0) {
    results.replaceChildren(el('p', null, EMPTY_MESSAGE));
    return;
  }
  const flags = flagNumbers(lines);
  const byLine = new Map();
  for (const flag of flags) {
    if (!byLine.has(flag.lineIndex)) byLine.set(flag.lineIndex, []);
    byLine.get(flag.lineIndex).push(flag);
  }

  const list = el('ol', 'transcript');
  for (const line of lines) {
    const lineFlags = byLine.get(line.index) ?? [];
    const item = el('li', lineFlags.length ? 'line flagged' : 'line');
    const info = meta(line);
    if (info) item.append(info);
    item.append(spokenText(line.spoken, lineFlags));
    if (lineFlags.length) item.append(flagList(lineFlags));
    list.append(item);
  }

  const parts = [exportDetails(details), lines.length ? list : null].filter(Boolean);
  results.replaceChildren(...parts);
}

checkButton.addEventListener('click', () => {
  show(parseTranscript(transcript.value));
});
