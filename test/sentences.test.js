// Unit tests for splitSentences. Case numbers match
// specs/02-03-timestamps-speakers-numbers/validation.md §2.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { splitSentences } from '../public/js/sentences.js';

const texts = (text) => splitSentences(text).map((s) => s.text);

// Rebuild the original from the pieces and the gaps between them.
function rebuild(text, pieces) {
  let out = '';
  let last = pieces.length ? pieces[0].start : 0;
  for (const p of pieces) {
    out += text.slice(last, p.start) + p.text;
    last = p.end;
  }
  return out;
}

test('2.1 splits after a full stop followed by a capital', () => {
  assert.deepEqual(
    texts('We asked for £50,000 and the board approved 15. So, we\'ve got £15,000 to spend.'),
    ['We asked for £50,000 and the board approved 15.', 'So, we\'ve got £15,000 to spend.'],
  );
});

test('2.2 never splits inside decimals', () => {
  assert.deepEqual(texts('The price is £40.50 each. It was 1.5m last year.'), [
    'The price is £40.50 each.',
    'It was 1.5m last year.',
  ]);
});

test('2.3 never splits inside times', () => {
  assert.deepEqual(texts('We start at 3.30pm. Then lunch.'), ['We start at 3.30pm.', 'Then lunch.']);
});

test('2.4 does not split after abbreviations or before lower case', () => {
  assert.deepEqual(texts('Dr. Shah agreed, e.g. the venue. Mr. Nowak didn\'t.'), [
    'Dr. Shah agreed, e.g. the venue.',
    'Mr. Nowak didn\'t.',
  ]);
});

test('2.4a "No." is a sentence on its own, except before a number', () => {
  assert.deepEqual(texts('No. We can\'t.'), ['No.', 'We can\'t.']);
  assert.deepEqual(texts('It is item No. 5 on the list.'), ['It is item No. 5 on the list.']);
});

test('2.4b single capital initials do not end a sentence', () => {
  assert.deepEqual(texts('Ask J. Smith about it.'), ['Ask J. Smith about it.']);
});

test('2.5 splits on ? ! and … and copes with two spaces', () => {
  const text = 'Is it done? Yes! Great…  Thanks.';
  const pieces = splitSentences(text);
  assert.deepEqual(pieces.map((p) => p.text), ['Is it done?', 'Yes!', 'Great…', 'Thanks.']);
  assert.equal(rebuild(text, pieces), text);
});

test('2.6 a closing quote stays with its sentence', () => {
  assert.deepEqual(texts('He said "fine." Then left.'), ['He said "fine."', 'Then left.']);
});

test('2.7 a digit can start a sentence', () => {
  assert.deepEqual(texts('approved 15. 17 of those were late.'), ['approved 15.', '17 of those were late.']);
});

test('2.8 no split without a space after the full stop', () => {
  assert.deepEqual(texts('It\'s now.The end'), ['It\'s now.The end']);
});

test('2.9 a line with no full stop is one sentence', () => {
  assert.deepEqual(texts('and then we stopped'), ['and then we stopped']);
});

test('2.9a empty or blank text gives no sentences', () => {
  assert.deepEqual(splitSentences(''), []);
  assert.deepEqual(splitSentences('   '), []);
});

test('2.9b a currency sign, an opening quote or a script without capitals can start a sentence', () => {
  assert.deepEqual(texts('It was agreed. £40 each.'), ['It was agreed.', '£40 each.']);
  assert.deepEqual(texts('He stopped. "Really?" she said.'), ['He stopped.', '"Really?" she said.']);
  assert.deepEqual(texts('Thank you. 谢谢大家。'), ['Thank you.', '谢谢大家。']);
});

test('2.11 spacing inside a sentence is kept exactly', () => {
  assert.deepEqual(texts('we  can\'t   do it. Next.'), ['we  can\'t   do it.', 'Next.']);
});

test('2.12 every piece is an exact slice of the input (start and end)', () => {
  const text = '  Right. Good morning everyone.  ';
  for (const p of splitSentences(text)) assert.equal(text.slice(p.start, p.end), p.text);
  assert.deepEqual(texts(text), ['Right.', 'Good morning everyone.']);
});

test('2.13 is pure and imports without document or window', () => {
  assert.equal(typeof globalThis.document, 'undefined');
  const text = 'One. Two.';
  assert.deepEqual(splitSentences(text), splitSentences(text));
});

// 2.10: every paragraph in every sample splits into exactly the expected sentences.
// The expected files list sentences in order. For each pasted line, the part from
// the first expected sentence to the end of the line is the paragraph.
test('2.10 every sample paragraph splits into the expected sentences', async () => {
  const dir = new URL('../samples/expected/', import.meta.url);
  const files = (await readdir(dir)).filter((f) => f.endsWith('.json'));
  assert.ok(files.length >= 8, 'expected results for every sample');
  for (const file of files) {
    const expected = JSON.parse(await readFile(new URL(file, dir), 'utf8'));
    const sample = await readFile(new URL(`../samples/${expected.sample}`, import.meta.url), 'utf8');
    const want = expected.sentences.map((s) => s.spoken);
    let next = 0;
    for (const line of sample.split(/\r\n|\r|\n/)) {
      if (next >= want.length) break;
      const at = line.indexOf(want[next]);
      if (at === -1) continue;
      const paragraph = line.slice(at).trimEnd();
      const pieces = splitSentences(paragraph);
      const got = pieces.map((p) => p.text);
      const slice = want.slice(next, next + got.length);
      assert.deepEqual(got, slice, `${expected.sample}: ${paragraph}`);
      assert.equal(rebuild(paragraph, pieces), paragraph, `${expected.sample}: words changed`);
      next += got.length;
    }
    assert.equal(next, want.length, `${expected.sample}: not every expected sentence was found`);
  }
});
