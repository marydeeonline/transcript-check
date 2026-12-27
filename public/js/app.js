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
    box.append(el('mark', flag.level, spoken.slice(flag.start, flag.end)));
    at = flag.end;
  }
  box.append(document.createTextNode(spoken.slice(at)));
  return box;
}

const LEVEL_LABELS = { 'looks-wrong': 'Looks wrong', 'worth-checking': 'Worth checking' };
const looksWrong = (flag) => flag.level === 'looks-wrong';
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// The sentence's highest level (R55).
const levelOf = (flags) => (flags.some(looksWrong) ? 'looks-wrong' : 'worth-checking');

// "1 flag looks wrong, 2 worth checking" for screen readers (R57).
function levelCounts(flags) {
  const wrong = flags.filter(looksWrong).length;
  const worth = flags.length - wrong;
  if (!wrong) return `${plural(worth, 'flag')} worth checking`;
  const first = `${plural(wrong, 'flag')} ${wrong === 1 ? 'looks' : 'look'} wrong`;
  return worth ? `${first}, ${worth} worth checking` : first;
}

// The marker and the list of flags under a sentence (R47, R49, R51, R55-R57).
function flagList(flags) {
  const level = levelOf(flags);
  const box = el('div', 'flags');
  const marker = el('span', `marker ${level}`, LEVEL_LABELS[level]);
  marker.append(hidden(`: ${levelCounts(flags)}`));
  const list = el('ul');
  for (const flag of flags) {
    const item = el('li');
    if (looksWrong(flag)) item.append(el('span', 'level-label', LEVEL_LABELS['looks-wrong']), document.createTextNode(' '));
    item.append(el('q', 'excerpt', flag.excerpt), document.createTextNode(` ${flag.reason}`));
    list.append(item);
  }
  const pointer = el('p', 'pointer');
  pointer.append(el('span', 'pointer-label', 'Where to check: '), document.createTextNode(flags[0].pointer));
  box.append(marker, list, pointer);
  return box;
}

// The line at the top: how many flags at each level, with links to the ones
// that look wrong (R58-R60).
function summary(flags) {
  const box = el('section', 'summary');
  box.setAttribute('aria-label', 'Summary');
  const line = el('p');
  if (flags.length === 0) {
    line.textContent = 'Nothing to check: no numbers or dates found.';
    box.append(line);
    return box;
  }
  const wrong = flags.filter(looksWrong);
  line.append(el('strong', 'count-wrong', `Looks wrong: ${wrong.length}`));
  wrong.forEach((flag, i) => {
    line.append(document.createTextNode(i === 0 ? ' — ' : ', '));
    const link = el('a', 'jump', `“${flag.excerpt}” (sentence ${flag.lineIndex + 1})`);
    link.href = `#sentence-${flag.lineIndex + 1}`;
    line.append(link);
  });
  line.append(document.createTextNode(` · Worth checking: ${flags.length - wrong.length}`));
  box.append(line);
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
    const item = el('li', lineFlags.length ? `line flagged ${levelOf(lineFlags)}` : 'line');
    item.id = `sentence-${line.index + 1}`;
    item.tabIndex = -1;
    const info = meta(line);
    if (info) item.append(info);
    item.append(spokenText(line.spoken, lineFlags));
    if (lineFlags.length) item.append(flagList(lineFlags));
    list.append(item);
  }

  const parts = [lines.length ? summary(flags) : null, exportDetails(details), lines.length ? list : null].filter(Boolean);
  results.replaceChildren(...parts);
}

// A summary link moves to its sentence and gives it focus (R59).
results.addEventListener('click', (event) => {
  const link = event.target.closest('a.jump');
  if (!link) return;
  event.preventDefault();
  const target = document.getElementById(link.hash.slice(1));
  target.scrollIntoView({ block: 'center' });
  target.focus({ preventScroll: true });
});

checkButton.addEventListener('click', () => {
  show(parseTranscript(transcript.value));
});
