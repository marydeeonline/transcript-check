// Unit tests for parseTranscript. Case numbers match
// specs/02-03-timestamps-speakers-numbers/validation.md §1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { parseTranscript } from '../public/js/transcript.js';

const sample = (name) => readFile(new URL(`../samples/${name}`, import.meta.url), 'utf8');
const expectedFor = async (name) =>
  JSON.parse(await readFile(new URL(`../samples/expected/${name.replace(/\.txt$/, '.json')}`, import.meta.url), 'utf8'));

// Just the parts the tests compare.
const view = (lines) => lines.map(({ spoken, speaker, timestamp }) => ({ spoken, speaker, timestamp }));
const one = (text) => {
  const { lines } = parseTranscript(text);
  assert.equal(lines.length, 1, `expected one item for: ${text}`);
  return lines[0];
};

async function matchesExpected(name) {
  const text = await sample(name);
  const expected = await expectedFor(name);
  const { details, lines } = parseTranscript(text);
  assert.deepEqual(details, expected.details, `${name}: details`);
  assert.deepEqual(
    view(lines),
    expected.sentences.map(({ spoken, speaker, timestamp }) => ({ spoken, speaker, timestamp })),
    `${name}: sentences`,
  );
  lines.forEach((line, i) => assert.equal(line.index, i, `${name}: index ${i}`));
  return { text, details, lines };
}

// ---------- 1a. Google Meet ----------

test('1.1 + 1.2 Google Meet without times: details picked out, every sentence as expected', async () => {
  const { details, lines } = await matchesExpected('google-meet-real-export.txt');
  assert.deepEqual(details.attendees, ['Mary Dee']);
  for (const line of lines) {
    assert.equal(line.speaker, 'Mary Dee');
    assert.equal(line.timestamp, null);
  }
});

test('1.3 Google Meet export details never appear as speech', async () => {
  const { lines } = parseTranscript(await sample('google-meet-real-export.txt'));
  for (const line of lines) {
    assert.ok(!/Attendees|Transcript|Meeting ended|00:01:42/.test(line.spoken), line.spoken);
  }
});

test('1.4 "Attendees" without a later "Transcript", or in the middle, stays as speech', () => {
  let { details, lines } = parseTranscript('Attendees\nMary Dee: Hello there.');
  assert.deepEqual(details, { attendees: [], other: [] });
  assert.equal(lines[0].spoken, 'Attendees');
  ({ details, lines } = parseTranscript('Mary Dee: Hello.\nAttendees\nTranscript\nMary Dee: Bye.'));
  assert.deepEqual(details, { attendees: [], other: [] });
  assert.deepEqual(lines.map((l) => l.spoken), ['Hello.', 'Attendees', 'Transcript', 'Bye.']);
});

test('1.5 a closing line that is not after the last speech stays as speech', () => {
  const { details, lines } = parseTranscript('Mary Dee: Hello.\nMeeting ended after 00:01:42\nMary Dee: One more.');
  assert.deepEqual(details.other, []);
  assert.ok(lines.some((l) => l.spoken === 'Meeting ended after 00:01:42'));
});

test('1.5a + 1.5b Google Meet with times: title and closing line are details; times head paragraphs', async () => {
  const { lines } = await matchesExpected('google-meet-real-export-with-times.txt');
  const times = [...new Set(lines.map((l) => l.timestamp))];
  assert.deepEqual(times, ['00:00:08', '00:00:30', '00:00:49', '00:01:11']);
  for (const line of lines) assert.ok(!/^\d{2}:\d{2}:\d{2}$/.test(line.spoken), 'a time line was shown');
});

test('1.5c Google Meet title, times and duration never appear in the speech', async () => {
  const { lines } = parseTranscript(await sample('google-meet-real-export-with-times.txt'));
  for (const line of lines) {
    assert.ok(!/Dec 27|13:25|Transcription ended|00:01:54/.test(line.spoken), line.spoken);
  }
});

test('1.5d the computer-generated note is a detail after the closing line, but speech inside a paragraph', async () => {
  const { lines } = await matchesExpected('google-meet-made-up-note.txt');
  assert.ok(lines.some((l) => l.spoken.includes('computer generated')), 'the words inside speech are kept');
});

test('1.5e a Google Meet export with only one time line still reads it as a time', () => {
  const text = 'Meeting Jan 5, 2027 at 09:00 GMT - Transcript\n00:00:03\n\nPriya Shah: Good morning.\n\nTranscription ended after 00:00:09';
  const { details, lines } = parseTranscript(text);
  assert.deepEqual(details.other, ['Meeting Jan 5, 2027 at 09:00 GMT - Transcript', 'Transcription ended after 00:00:09']);
  assert.deepEqual(view(lines), [{ spoken: 'Good morning.', speaker: 'Priya Shah', timestamp: '00:00:03' }]);
});

// ---------- 1b. Teams, Zoom and general layouts ----------

test('1.6 Teams heading layout', () => matchesExpected('teams-heading.txt'));
test('1.7 older Teams layout (time range, then name, then speech)', () => matchesExpected('teams-older-range.txt'));
test('1.8 Zoom subtitle-style text (WEBVTT and block numbers not shown)', () => matchesExpected('zoom-vtt-paste.txt'));
test('1.9 Zoom saved-transcript layout', () => matchesExpected('zoom-saved.txt'));
test('1.20 inline layouts L1-L5', () => matchesExpected('inline-labels.txt'));

test('1.10 L1: timestamp, speaker, colon, speech', () => {
  assert.deepEqual(view([one('[00:14:32] Sarah Jones: We\'ve moved it.')]), [
    { spoken: 'We\'ve moved it.', speaker: 'Sarah Jones', timestamp: '00:14:32' },
  ]);
  assert.equal(one('(00:14:32) Sarah Jones: Fine.').timestamp, '00:14:32');
});

test('1.11 L2: speaker, timestamp, colon, speech', () => {
  assert.deepEqual(view([one('Sarah Jones 00:14:32: We\'ve moved it.')]), [
    { spoken: 'We\'ve moved it.', speaker: 'Sarah Jones', timestamp: '00:14:32' },
  ]);
});

test('1.11a L3: speaker, colon, speech', () => {
  assert.deepEqual(view([one('Sarah Jones: We\'ve moved it.')]), [
    { spoken: 'We\'ve moved it.', speaker: 'Sarah Jones', timestamp: null },
  ]);
});

test('1.12 L4: a time at the start counts when at least two other lines start with one', () => {
  const { lines } = parseTranscript('00:14:32 One.\n00:14:40 Two.\n00:14:51 Three.');
  assert.deepEqual(lines.map((l) => [l.timestamp, l.speaker, l.spoken]), [
    ['00:14:32', null, 'One.'], ['00:14:40', null, 'Two.'], ['00:14:51', null, 'Three.'],
  ]);
});

test('1.13 a lone time at the start of a line stays in the speech', () => {
  const line = one('14:30 works for me.');
  assert.equal(line.timestamp, null);
  assert.equal(line.spoken, '14:30 works for me.');
});

test('1.13a a time inside the speech is never a timestamp', () => {
  const line = one('Sarah: The meeting is at 2:30 today.');
  assert.equal(line.timestamp, null);
  assert.equal(line.spoken, 'The meeting is at 2:30 today.');
});

test('1.13b timestamps with fractions, brackets and ranges', () => {
  const { lines } = parseTranscript('00:00:04,120 --> 00:00:07,000\nA: One.\n[0:0:8.1 - 0:0:9.0]\nB: Two.\n(00:01:00)\nC: Three.');
  assert.deepEqual(lines.map((l) => l.timestamp), ['00:00:04,120', '0:0:8.1', '00:01:00']);
});

test('1.13c minutes or seconds of 60 or more are not a time', () => {
  const { lines } = parseTranscript('00:61:00 a\n00:00:75 b\n00:00:10 c');
  assert.ok(lines.every((l) => l.timestamp === null));
});

test('1.14 a line under a heading with its own label uses its own speaker', () => {
  const { lines } = parseTranscript('Sarah Jones   0:03\nHello.\nTomasz Nowak: Hi.');
  assert.deepEqual(lines.map((l) => [l.speaker, l.timestamp]), [['Sarah Jones', '0:03'], ['Tomasz Nowak', '0:03']]);
});

test('1.15 a heading with no speech after it is kept as an item with no spoken text', () => {
  const { lines } = parseTranscript('Sarah Jones   0:03\nTomasz Nowak   0:09\nHi.');
  assert.deepEqual(view(lines), [
    { spoken: '', speaker: 'Sarah Jones', timestamp: '0:03' },
    { spoken: 'Hi.', speaker: 'Tomasz Nowak', timestamp: '0:09' },
  ]);
});

test('1.15a a name and colon on their own line head the speech below', () => {
  const { lines } = parseTranscript('Sarah Jones:\nWe have moved it.');
  assert.deepEqual(view(lines), [{ spoken: 'We have moved it.', speaker: 'Sarah Jones', timestamp: null }]);
});

test('1.16 an unlabelled line does not inherit the previous speaker', () => {
  const { lines } = parseTranscript('Sarah: Hello.\nAnd another thing.');
  assert.deepEqual(lines.map((l) => l.speaker), ['Sarah', null]);
});

test('1.17 names from many backgrounds, notes in brackets and generic labels are speakers', () => {
  for (const name of ['Zoë O\'Brien', 'Jean-Luc van der Berg', '李明', 'Sarah Jones (Guest)', 'Speaker 1',
    'Speaker 12', 'Unknown Speaker', 'Participant 3', 'Guest', 'Ngozi Okonjo-Iweala', 'José María García',
    'Mohammed bin Salman', 'Siobhán Ní Bhriain', 'Aditi Rao (External)']) {
    assert.equal(one(`${name}: Hello.`).speaker, name, name);
  }
});

test('1.18 labels that are not speakers stay in the speech', () => {
  for (const text of ['Note: check this.', 'Action item: send it.', 'Agenda item 3: venue.', 'So: where were we?',
    'Monday: the venue.', 'Re: the budget.', 'The board of trustees and finance: agreed.', 'Next steps: send it.',
    'Basically: yes.', 'Important: read this.']) {
    const line = parseTranscript(text).lines[0];
    assert.equal(line.speaker, null, text);
    assert.equal(parseTranscript(text).lines.map((l) => l.spoken).join(' '), text, text);
  }
});

test('1.19 sound tags and a lone name stay in the speech', () => {
  assert.equal(one('[inaudible] we can do that').spoken, '[inaudible] we can do that');
  assert.equal(one('[laughter]').speaker, null);
  const line = one('Sarah Jones');
  assert.equal(line.speaker, null);
  assert.equal(line.spoken, 'Sarah Jones');
});

test('1.19a a block number only disappears straight before a time heading', () => {
  assert.deepEqual(parseTranscript('12\nWe agreed.').lines.map((l) => l.spoken), ['12', 'We agreed.']);
});

test('1.21 Feature 1 still holds: blank lines, line endings, empty input, inner spacing', () => {
  assert.deepEqual(parseTranscript(''), { details: { attendees: [], other: [] }, lines: [] });
  assert.deepEqual(parseTranscript('  \n\n\t \r\n').lines, []);
  const unix = parseTranscript('Sarah: One.\n\nTomasz: Two.');
  const windows = parseTranscript('Sarah: One.\r\n\r\nTomasz: Two.');
  assert.deepEqual(windows, unix);
  assert.equal(parseTranscript('A\rB').lines.length, 2);
  assert.equal(one('Sarah: we  can\'t   do it').spoken, 'we  can\'t   do it');
  assert.equal(one('<script>alert(1)</script>').spoken, '<script>alert(1)</script>');
});

test('1.21a each item records the pasted line it came from', async () => {
  const { lines } = parseTranscript(await sample('google-meet-real-export.txt'));
  assert.equal(lines[0].pastedLine, 4);
  assert.equal(lines.at(-1).pastedLine, 5);
});

test('1.22 is pure and imports without document or window', async () => {
  assert.equal(typeof globalThis.document, 'undefined');
  const text = await sample('inline-labels.txt');
  assert.deepEqual(parseTranscript(text), parseTranscript(text));
});

test('1.23 every sample has an expected-results file', async () => {
  const txt = (await readdir(new URL('../samples/', import.meta.url))).filter((f) => f.endsWith('.txt'));
  for (const name of txt) await expectedFor(name);
});

test('1.24 reads a 5,000-line transcript quickly', async () => {
  const text = await readFile(new URL('./fixtures/large-5000.txt', import.meta.url), 'utf8');
  const start = performance.now();
  parseTranscript(text);
  assert.ok(performance.now() - start < 300, 'took too long');
});

test('1.25 headings written time first', () => {
  for (const heading of ['[00:14:32] Sarah Jones', '00:14:32 Sarah Jones']) {
    assert.deepEqual(view(parseTranscript(`${heading}\nWe moved it.`).lines), [
      { spoken: 'We moved it.', speaker: 'Sarah Jones', timestamp: '00:14:32' },
    ], heading);
  }
});

test('1.26 a time line, then "Name:" on its own line, then speech', () => {
  const text = '00:00:01\nSarah Jones:\nOne.\n00:00:05\nTomasz Nowak:\nTwo.\n00:00:09\nSarah Jones:\nThree.';
  assert.deepEqual(parseTranscript(text).lines.map((l) => [l.speaker, l.timestamp, l.spoken]), [
    ['Sarah Jones', '00:00:01', 'One.'], ['Tomasz Nowak', '00:00:05', 'Two.'], ['Sarah Jones', '00:00:09', 'Three.'],
  ]);
});
