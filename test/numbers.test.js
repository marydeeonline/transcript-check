// Unit tests for flagNumbers. Case numbers match
// specs/02-03-timestamps-speakers-numbers/validation.md §3.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { parseTranscript } from '../public/js/transcript.js';
import { flagNumbers } from '../public/js/rules/numbers.js';

const flagsFor = (text) => flagNumbers(parseTranscript(text).lines);
const excerpts = (text) => flagsFor(text).map((f) => f.excerpt);
const only = (text) => {
  const flags = flagsFor(text);
  assert.equal(flags.length, 1, `expected one flag in "${text}", got ${JSON.stringify(flags.map((f) => f.excerpt))}`);
  return flags[0];
};
const sample = (name) => readFile(new URL(`../samples/${name}`, import.meta.url), 'utf8');

const NUMBER = 'Numbers are easily misheard, and a wrong number still reads naturally.';
const DATE = 'Dates are easily misheard, and a wrong date still reads naturally.';
const TIME = 'Times are easily misheard, and a wrong time still reads naturally.';
const CODE = 'A digit may be missing, especially if someone said \'double\' or \'triple\'. Check the number.';
const BROKEN = 'This number looks broken: a digit may be missing.';

// ---------- 3a. Real errors from Mary's exports ----------

for (const name of ['google-meet-real-export.txt', 'google-meet-real-export-with-times.txt']) {
  test(`3.1-3.4 the four real errors in ${name}`, async () => {
    const flags = flagNumbers(parseTranscript(await sample(name)).lines);
    const find = (excerpt) => {
      const found = flags.filter((f) => f.excerpt === excerpt);
      assert.equal(found.length, 1, `one flag for ${excerpt}`);
      return found[0];
    };

    const price = find('£4050');
    assert.equal(price.reason,
      'This could be £40.50, with the decimal point missing. Forty and fourteen also sound alike, and so do fifty and fifteen. Check which was said.');
    assert.equal(price.alternative, '£40.50');

    const lastYear = find('1450');
    assert.equal(lastYear.reason,
      'This could be £14.50, with the decimal point missing. Fourteen and forty also sound alike, and so do fifty and fifteen. Check which was said.');
    assert.equal(lastYear.alternative, '£14.50');

    const extension = find('407');
    assert.equal(extension.reason, CODE);
    assert.equal(extension.alternative, undefined);
    assert.ok(!flags.some((f) => /^one$/i.test(f.excerpt)), '"one more thing" is not a number');

    const broken = find('£,300');
    assert.equal(broken.reason, `${BROKEN} Check the figure.`);
  });
}

test('3.4a pointers in the export with times say "from" and the paragraph time', async () => {
  const flags = flagNumbers(parseTranscript(await sample('google-meet-real-export-with-times.txt')).lines);
  const pointer = (excerpt) => flags.find((f) => f.excerpt === excerpt).pointer;
  assert.equal(pointer('£4050'), 'Listen from 00:00:49 for the sentence starting "The price is £4050 per person.", or ask Mary Dee.');
  assert.equal(pointer('1450'), 'Listen from 00:00:49 for the sentence starting "Last year it was 1450.", or ask Mary Dee.');
  assert.equal(pointer('407'), 'Listen from 00:01:11 for the sentence starting "If you can\'t get in, ring…", or ask Mary Dee.');
  assert.equal(pointer('£,300'), 'Listen from 00:00:30 for the sentence starting "If it\'s more than£,300, it goes…", or ask Mary Dee.');
});

// 3.5 and 3.43: every flag in every sample matches the hand-written expected results.
test('3.5 + 3.43 every sample gives exactly the expected flags', async () => {
  const dir = new URL('../samples/expected/', import.meta.url);
  for (const file of (await readdir(dir)).filter((f) => f.endsWith('.json'))) {
    const expected = JSON.parse(await readFile(new URL(file, dir), 'utf8'));
    const { lines } = parseTranscript(await sample(expected.sample));
    const flags = flagNumbers(lines);
    const got = lines.map((line) => flags.filter((f) => f.lineIndex === line.index).map((f) => {
      const out = { excerpt: f.excerpt, kind: f.kind };
      if (f.pairs.length) out.pairs = f.pairs;
      if (f.alternative !== undefined) out.alternative = f.alternative;
      return out;
    }));
    const want = expected.sentences.map((s) => s.flags);
    assert.deepEqual(got, want, expected.sample);
    expected.sentences.forEach((s, i) => {
      for (const f of flags.filter((x) => x.lineIndex === i)) assert.equal(f.pointer, s.pointer, `${expected.sample}: ${s.spoken}`);
    });
  }
});

// ---------- 3b. What gets flagged ----------

test('3.6 figures with currency, percentages and multipliers', () => {
  assert.deepEqual(excerpts('We spent £15,000, about 30%, and 1.5m views.'), ['£15,000', '30%', '1.5m']);
});

test('3.7 figures inside words', () => {
  assert.deepEqual(excerpts('Use the Q3 figures and Covid-19 rules.'), ['Q3', 'Covid-19']);
});

test('3.8 number words', () => {
  assert.deepEqual(excerpts('Forty-two, out of a possible sixty.'), ['Forty-two', 'sixty']);
});

test('3.9 numbers over several words are one flag; other number words', () => {
  assert.deepEqual(excerpts('We need one hundred and fifty chairs.'), ['one hundred and fifty']);
  assert.deepEqual(excerpts('It takes two and a half days.'), ['two and a half']);
  for (const word of ['zero', 'nought', 'nil', 'twice']) assert.deepEqual(excerpts(`It was ${word} again.`), [word]);
  assert.deepEqual(excerpts('Order a dozen more.'), ['a dozen']);
  assert.deepEqual(excerpts('A thousand people came.'), ['A thousand']);
});

test('3.10 ordinals and double/triple', () => {
  assert.deepEqual(excerpts('By the end of the first quarter.'), ['first quarter']);
  assert.deepEqual(excerpts('See the 3rd item.'), ['3rd']);
  assert.deepEqual(excerpts('She came thirteenth overall.'), ['thirteenth']);
  assert.deepEqual(excerpts('The code is double five, triple seven.'), ['double five', 'triple seven']);
});

test('3.11 "double" on its own is not a number', () => {
  assert.deepEqual(excerpts('We could double the budget.'), []);
});

test('3.12 a day name next to a date is its own flag', () => {
  const flags = flagsFor('This is the update for Thursday the 14th of January.');
  assert.deepEqual(flags.map((f) => [f.excerpt, f.kind]), [['Thursday', 'tuesday-thursday'], ['14th of January', 'date']]);
});

test('3.13 dates are one flag each', () => {
  for (const date of ['14 March 2027', '14/03/2027', '2027-03-14', '30th of June', 'January 14']) {
    assert.deepEqual(excerpts(`It is due on ${date} at the latest.`), [date], date);
  }
});

test('3.14 day and month names on their own', () => {
  assert.deepEqual(excerpts('Send it by Friday or on monday.'), ['Friday', 'monday']);
  assert.deepEqual(excerpts('We start in June, not in May or since March.'), ['June', 'May', 'March']);
});

test('3.15 "may", "march" and "May I" are not months', () => {
  assert.deepEqual(excerpts('May I ask something?'), []);
  assert.deepEqual(excerpts('We may go, and they march on.'), []);
});

test('3.16 times and years in the speech', () => {
  assert.deepEqual(excerpts('We meet at 2:30 or at 3pm, maybe three o\'clock, as in 2017.'),
    ['2:30', '3pm', 'three o\'clock', '2017']);
});

test('3.17 words that are not used as numbers', () => {
  for (const text of ['No one came.', 'Someone said so.', 'One more thing.', 'And one last thing.', 'One other thing.',
    'The one thing I need is time.', 'One thing I\'d add is this.', 'First of all, thanks.', 'Just a second.',
    'That is the one we discussed.', 'At first it was hard.']) {
    assert.deepEqual(excerpts(text), [], text);
  }
});

test('3.18 "one" and ordinals used as numbers are flagged', () => {
  assert.deepEqual(excerpts('We need one more trainer.'), ['one']);
  assert.deepEqual(excerpts('It costs one hundred.'), ['one hundred']);
  assert.deepEqual(excerpts('It was one pound.'), ['one']);
  assert.deepEqual(excerpts('After the first session.'), ['first']);
});

test('3.19 vague amounts and "once" are not numbers', () => {
  assert.deepEqual(excerpts('A couple of people, a few more, several others, once we start.'), []);
});

test('3.20 speaker labels and timestamps are never flagged', () => {
  assert.deepEqual(flagsFor('[00:14:32] Speaker 1: Thanks.'), []);
});

test('3.21 headings, block numbers and export details are never flagged', async () => {
  for (const name of (await readdir(new URL('../samples/', import.meta.url))).filter((f) => f.endsWith('.txt'))) {
    const { lines } = parseTranscript(await sample(name));
    for (const flag of flagNumbers(lines)) {
      assert.equal(lines[flag.lineIndex].spoken.slice(flag.start, flag.end), flag.excerpt, `${name}: ${flag.excerpt}`);
    }
  }
});

// ---------- 3c. Reasons ----------

test('3.22 the normal number reason', () => {
  for (const text of ['It was 42.', 'It was forty-two.', 'It was 45.', 'It was £1.5m.', 'It was 4.15.', 'It was 2026.']) {
    assert.equal(only(text).reason, `${NUMBER} Check the figure.`, text);
  }
  for (const flag of flagsFor('Call 07700 900123 now.')) assert.equal(flag.reason, `${NUMBER} Check the figure.`);
});

test('3.23 the sound-alike reason names the right pair', () => {
  const cases = {
    'It was 15.': ['fifteen/fifty'], 'It was £15,000.': ['fifteen/fifty'], 'It was 15k.': ['fifteen/fifty'],
    'It was 115.': ['fifteen/fifty'], 'It was £40.': ['forty/fourteen'], 'It was forty thousand.': ['forty/fourteen'],
    'It was £1,300.': ['thirteen/thirty'], 'It was 1950.': ['nineteen/ninety', 'fifty/fifteen'],
    'It was 2030.': ['thirty/thirteen'], 'It was sixteen.': ['sixteen/sixty'], 'It was 90%.': ['ninety/nineteen'],
  };
  for (const [text, pairs] of Object.entries(cases)) {
    const flag = only(text);
    assert.deepEqual(flag.pairs, pairs, text);
    assert.match(flag.reason, /sound alike(, and so do [a-z ]+)?\. Check which was said\.$/, text);
  }
  assert.equal(only('It was 15.').reason, 'Fifteen and fifty sound alike. Check which was said.');
});

test('3.24 several pairs in one number', () => {
  assert.deepEqual(only('It was £13.50.').pairs, ['thirteen/thirty', 'fifty/fifteen']);
  assert.equal(only('It was £13.50.').reason, 'Thirteen and thirty sound alike, and so do fifty and fifteen. Check which was said.');
  assert.deepEqual(only('We start at 14:30.').pairs, ['fourteen/forty', 'thirty/thirteen']);
});

test('3.25 a code number keeps the code reason and adds the pair', () => {
  const flag = only('We are in room 115.');
  assert.equal(flag.kind, 'code');
  assert.equal(flag.reason, 'Fifteen and fifty sound alike, and a digit may be missing. Check the number.');
});

test('3.26 the 13th and the 30th always get the pair', () => {
  for (const text of ['Finish by the 13th.', 'Finish by the 30th.', 'Finish by 30th of June.', 'Finish by June 30.',
    'Finish by the thirteenth of May.', 'Finish by 30/06/2027.']) {
    const flag = only(text);
    assert.equal(flag.kind, 'date', text);
    assert.equal(flag.pairs.length, 1, text);
    assert.match(flag.reason, /^(Thirteenth and thirtieth|Thirtieth and thirteenth) sound alike\. Check which was said\.$/, text);
  }
});

test('3.27 other dates get the date reason, with no pair', () => {
  for (const text of ['It is the 14th of January.', 'Finish by the 19th.', 'Not by the 14th of next month.',
    'Due 14/03/2027.', 'It was the 14th of March 2017.', 'It is the 3rd of March.', 'It is the 21st of May.']) {
    const flag = only(text);
    assert.equal(flag.kind, 'date', text);
    assert.deepEqual(flag.pairs, [], text);
    assert.equal(flag.reason, `${DATE} Check the date.`, text);
  }
});

test('3.27b ordinals that are not dates follow the -teen/-ty rule', () => {
  assert.deepEqual(only('See the 14th item.').pairs, ['fourteenth/fortieth']);
  assert.equal(only('See the 14th item.').kind, 'number');
  assert.deepEqual(only('She came fifteenth place.').pairs, ['fifteenth/fiftieth']);
});

test('3.28 day reasons', () => {
  assert.equal(only('By Friday.').reason, 'Days of the week can be misheard. Check the day.');
  assert.equal(only('On Tuesday.').reason, 'Tuesday and Thursday sound alike. Check which was said.');
  assert.equal(only('On Thursday.').reason, 'Tuesday and Thursday sound alike. Check which was said.');
});

test('3.29 a month on its own gets the date reason; a time gets the time reason', () => {
  assert.equal(only('In June.').reason, `${DATE} Check the date.`);
  assert.equal(only('At 3pm.').reason, `${TIME} Check the time.`);
});

test('3.30 broken numbers', () => {
  for (const text of ['It was $.50 each.', 'It was ,300 in total.', 'It was 1,30 in total.', 'It was 15,0000 in total.', 'It was 1,,300.']) {
    const flag = only(text);
    assert.equal(flag.kind, 'broken', text);
    assert.equal(flag.reason, `${BROKEN} Check the figure.`, text);
  }
});

test('3.31 Indian-style groups are not broken', () => {
  const flag = only('It was 1,50,000 rupees.');
  assert.equal(flag.kind, 'number');
  assert.deepEqual(flag.pairs, ['fifty/fifteen']);
});

// ---------- 3d. Prices with no decimal point ----------

test('3.32 a price with no point gets the decimal reading', () => {
  assert.equal(only('It was £450.').alternative, '£4.50');
  assert.equal(only('Ring extension 4407.').reason, CODE);
  assert.equal(only('Meet in room 115.').reason, 'Fifteen and fifty sound alike, and a digit may be missing. Check the number.');
  assert.equal(only('It was £450.').reason,
    'This could be £4.50, with the decimal point missing. Fifty and fifteen also sound alike. Check which was said.');
  assert.equal(only('It was £4206.').reason, 'This could be £42.06, with the decimal point missing. Check which was said.');
});

test('3.33 round amounts do not', () => {
  assert.equal(only('It was £1300.').alternative, undefined);
  assert.equal(only('It was £4000.').alternative, undefined);
});

test('3.34 amounts with a comma or a point do not', () => {
  assert.equal(only('It was £15,000.').alternative, undefined);
  assert.equal(only('It was £40.50.').alternative, undefined);
});

test('3.35 money mentioned nearby counts, with no currency sign', () => {
  assert.equal(only('It costs 450 each.').alternative, '4.50');
  const flags = flagsFor('The fee is £20 per person. Last year it was 1450.');
  assert.equal(flags.find((f) => f.excerpt === '1450').alternative, '£14.50');
});

test('3.36 no money nearby, no decimal reading', () => {
  assert.equal(only('We had 450 replies.').alternative, undefined);
});

test('3.37 years do not get the decimal reading', () => {
  assert.equal(only('The price went up in 2019.').alternative, undefined);
});

test('3.38 the decimal reading always says "could be"', () => {
  for (const text of ['It was £450.', 'It was £4050.', 'It costs 450 each.']) {
    const { reason } = only(text);
    assert.match(reason, /^This could be .+, with the decimal point missing\./);
    assert.doesNotMatch(reason, /should be|was said to be|is actually/);
  }
});

// ---------- 3e. Every flag ----------

test('3.39 + 3.40 every flag has the right shape', async () => {
  for (const name of (await readdir(new URL('../samples/', import.meta.url))).filter((f) => f.endsWith('.txt'))) {
    const { lines } = parseTranscript(await sample(name));
    for (const flag of flagNumbers(lines)) {
      const line = lines[flag.lineIndex];
      assert.equal(flag.type, 'number');
      assert.equal(flag.source, 'rules');
      assert.ok(flag.reason.length > 20 && /\.$/.test(flag.reason), flag.reason);
      if (flag.alternative !== undefined) assert.ok(flag.reason.startsWith(`This could be ${flag.alternative},`), flag.reason);
      assert.equal(line.spoken.slice(flag.start, flag.end), flag.excerpt);
      assert.equal(flag.speaker, line.speaker);
      assert.equal(flag.timestamp, line.timestamp);
      assert.ok(Array.isArray(flag.pairs));
    }
  }
});

test('3.41 + 3.42 the pointer in all four combinations', () => {
  const pointer = (text) => only(text).pointer;
  assert.equal(pointer('Sarah Jones   0:03\nWe need 16 chairs for the room today.'),
    'Listen from 0:03 for the sentence starting "We need 16 chairs for the…", or ask Sarah Jones.');
  assert.equal(pointer('00:00:01 Hi.\n00:00:02 Hello.\n00:00:03 We need 16 chairs.'),
    'Listen from 00:00:03 for the sentence starting "We need 16 chairs.".');
  assert.equal(pointer('Sarah Jones: We need 16 chairs for the room today.'),
    'Ask Sarah Jones, or find the sentence starting "We need 16 chairs for the…" in the recording.');
  assert.equal(pointer('We need 16 chairs.'), 'Find the sentence starting "We need 16 chairs." in the recording.');
});

test('3.44 reads and flags a 5,000-line transcript quickly', async () => {
  const text = await readFile(new URL('./fixtures/large-5000.txt', import.meta.url), 'utf8');
  const start = performance.now();
  flagNumbers(parseTranscript(text).lines);
  assert.ok(performance.now() - start < 500, 'took too long');
});

test('3.45 is pure and imports without document or window', () => {
  assert.equal(typeof globalThis.document, 'undefined');
  const { lines } = parseTranscript('We need 16 chairs.');
  assert.deepEqual(flagNumbers(lines), flagNumbers(lines));
});

// ---------- 3f. Two levels (R52-R54) ----------

test('3.46 broken numbers and prices with a decimal reading look wrong', () => {
  for (const text of ['It was £,300.', 'It was 1,30 in total.', 'It was £4050.', 'It costs 450 each.']) {
    assert.equal(only(text).level, 'looks-wrong', text);
  }
});

test('3.47 every other flag is worth checking, including codes', () => {
  for (const text of ['Ring extension 407.', 'Meet in room 115.', 'It was 15.', 'By Friday.', 'On Thursday.',
    'Due 14/03/2027.', 'At 3pm.', 'It was £15,000.', 'It was £1300.', 'Use the Q3 figures.']) {
    assert.equal(only(text).level, 'worth-checking', text);
  }
});

for (const name of ['google-meet-real-export.txt', 'google-meet-real-export-with-times.txt']) {
  test(`3.48 in ${name}, three flags look wrong and 22 are worth checking`, async () => {
    const flags = flagNumbers(parseTranscript(await sample(name)).lines);
    assert.deepEqual(flags.filter((f) => f.level === 'looks-wrong').map((f) => f.excerpt), ['£,300', '£4050', '1450']);
    assert.equal(flags.filter((f) => f.level === 'worth-checking').length, 22);
  });
}

test('3.49 no reason ever says something is wrong', async () => {
  for (const name of (await readdir(new URL('../samples/', import.meta.url))).filter((f) => f.endsWith('.txt'))) {
    for (const flag of flagNumbers(parseTranscript(await sample(name)).lines)) {
      assert.doesNotMatch(flag.reason, /\b(is|was|are|were) wrong\b/i, flag.reason);
      assert.ok(['looks-wrong', 'worth-checking'].includes(flag.level), flag.excerpt);
    }
  }
});
