// Unit tests for splitLines. Case numbers match specs/01-paste-and-display/validation.md §1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { splitLines } from '../public/js/lines.js';

const texts = (lines) => lines.map((line) => line.text);

test('1.1 splits Unix line endings into numbered Line objects', () => {
  assert.deepEqual(splitLines('Hello\nWorld'), [
    { index: 0, text: 'Hello' },
    { index: 1, text: 'World' },
  ]);
});

test('1.2 splits Windows line endings and leaves no \\r behind', () => {
  const lines = splitLines('A\r\nB\r\nC');
  assert.deepEqual(texts(lines), ['A', 'B', 'C']);
  for (const line of lines) assert.ok(!line.text.includes('\r'));
});

test('1.3 splits old Mac line endings', () => {
  assert.deepEqual(texts(splitLines('A\rB')), ['A', 'B']);
});

test('1.4 drops blank lines and numbers without gaps', () => {
  assert.deepEqual(splitLines('A\n\n\nB'), [
    { index: 0, text: 'A' },
    { index: 1, text: 'B' },
  ]);
});

test('1.5 treats whitespace-only lines as blank', () => {
  assert.deepEqual(texts(splitLines('A\n   \n\t\nB')), ['A', 'B']);
});

test('1.6 trims spaces at both ends of a line', () => {
  assert.deepEqual(texts(splitLines('   Sarah: hi   ')), ['Sarah: hi']);
});

test('1.7 keeps spacing inside a line exactly', () => {
  assert.deepEqual(texts(splitLines("we  can't   do it")), ["we  can't   do it"]);
});

test('1.8 trims non-breaking spaces at both ends', () => {
  assert.deepEqual(texts(splitLines('\u00A0A\u00A0')), ['A']);
});

test('1.9 empty text gives no lines', () => {
  assert.deepEqual(splitLines(''), []);
});

test('1.10 only whitespace and blank lines gives no lines', () => {
  assert.deepEqual(splitLines('  \n\n\t \r\n'), []);
});

test('1.11 leaves HTML-like text unchanged', () => {
  const input = '<script>alert(1)</script>';
  assert.deepEqual(texts(splitLines(input)), [input]);
});

test('1.12 leaves Unicode and emoji unchanged', () => {
  const input = 'Zoë said café — 50% 👍🏽 👨‍👩‍👧';
  assert.deepEqual(texts(splitLines(input)), [input]);
});

test('1.13 ignores a trailing newline', () => {
  assert.deepEqual(texts(splitLines('A\nB\n')), ['A', 'B']);
});

test('1.14 is pure: same input gives equal output, input unchanged', () => {
  const input = '  Sarah: we approved it \r\n\r\nTom: fifteen  ';
  const copy = input.slice();
  const first = splitLines(input);
  const second = splitLines(input);
  assert.deepEqual(first, second);
  assert.notEqual(first, second); // a fresh array each call, not shared state
  assert.equal(input, copy);
});

test('1.15 imports in Node with no document or window', async () => {
  assert.equal(typeof globalThis.document, 'undefined');
  assert.equal(typeof globalThis.window, 'undefined');
  assert.equal(typeof splitLines, 'function');
  const source = await readFile(new URL('../public/js/lines.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /\b(document|window)\b/);
});

test('1.16 splits a 5,000-line transcript in under 100 ms', () => {
  // Generated here for now. Task 7 adds the 5,000-line fixture file.
  const rows = [];
  for (let i = 0; i < 5000; i++) {
    const s = String(i % 60).padStart(2, '0');
    rows.push(`Speaker ${i % 4} 00:${String(Math.floor(i / 60) % 60).padStart(2, '0')}:${s}  we can't approve 15 items`);
  }
  const input = rows.join('\n');
  const start = performance.now();
  const lines = splitLines(input);
  const elapsed = performance.now() - start;
  assert.equal(lines.length, 5000);
  assert.ok(elapsed < 100, `took ${elapsed.toFixed(1)} ms`);
});
