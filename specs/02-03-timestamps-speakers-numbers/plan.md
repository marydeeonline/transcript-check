# Features 2 + 3: Read timestamps and speakers, and flag numbers — Plan

Branch: `feature/02-03-timestamps-speakers-numbers`
Requirements: [requirements.md](requirements.md) · Validation: [validation.md](validation.md)

## Approach

Two pure steps, then display:

1. **Read the transcript** (`parseTranscript(text) → { details, lines }`). Splits the text into pasted lines with Feature 1's splitter. Picks out Google Meet export details, headings and block numbers. Gives each piece of speech its speaker and timestamp, then splits the speech into sentences. Each sentence is one `Line`.
2. **Flag numbers** (`flagNumbers(lines) → Flag[]`). Looks only at each sentence's spoken text, finds every number and date, builds the reason, and adds the "where to check" pointer when there's no timestamp. Features 4, 5 and 7 will follow the same pattern: lines in, flags out.
3. **Display** (`app.js`). Draws the "From the export" area, then each numbered sentence with its speaker and time area, `<mark>` highlights and the list of flags underneath.

Formats are built in priority order: Google Meet first (tested on Mary's two real exports, with and without times), then Teams, then Zoom.

### Proposed file layout

New and changed files only.

```
public/js/
  lines.js              # unchanged: splitLines(text) -> pasted lines
  transcript.js         # new, pure: parseTranscript(text) -> { details, lines }
  sentences.js          # new, pure: splitSentences(text) -> sentence pieces
  speaker-words.js      # new: never-a-speaker list, generic labels, small name words
  rules/
    numbers.js          # new, pure: flagNumbers(lines) -> Flag[]
    number-words.js     # new: number words, ordinals, exceptions, day and month names,
                        #      price words, code words
    reasons.js          # new: reason openings, sound-alike pairs, price warning,
                        #      "what to check" endings, pointer wording
  app.js                # changed: uses parseTranscript and flagNumbers, draws everything
public/styles.css       # changed: export details area, speaker/time area, marker, highlights
samples/
  README.md                   # what samples are; never used for success measures
  google-meet-real-export.txt            # Mary's real export, no times (saved 2026-12-27, unchanged)
  google-meet-real-export-with-times.txt # Mary's real export, with times (saved 2026-12-27, unchanged)
  expected/*.json                        # hand-written expected sentences, speakers, times, flags
                                         # and pointers, one file per sample
  google-meet-made-up-note.txt           # made-up G2 export with a "computer generated" note
  teams-heading.txt           # made-up, Teams layout (T1)
  teams-older-range.txt       # made-up, older Teams layout (T2)
  zoom-vtt-paste.txt          # made-up, Zoom subtitle-style layout (Z1)
  zoom-saved.txt              # made-up, Zoom saved-transcript layout (Z2)
  inline-labels.txt           # made-up, L1-L5 mixed, incl. a non-native speaker's phrasing
benchmark/
  README.md                   # real, verified transcripts only; none yet
test/
  transcript.test.js          # validation §1
  sentences.test.js           # validation §2
  numbers.test.js             # validation §3
scripts/
  check-page.js               # extended (validation §4)
  count-flags.js              # new (validation §5)
package.json                  # new script: "count:flags"
```

The constitution changes are already made on this branch: the mission (price exception), tech stack (`Line` and `Flag` shapes, `alternative` rule) and roadmap (formats order, price and broken-number reasons, new Feature 20).

## Tasks, in order

1. **Samples and benchmark folders.** Write the READMEs, the expected results for the real export, and the made-up Teams and Zoom samples. The made-up samples copy each layout exactly and use invented words.
2. **Tests first for sentences.** `test/sentences.test.js` (validation §2), watch them fail, then write `sentences.js`.
3. **Tests first for reading the transcript.** `test/transcript.test.js` (validation §1). Google Meet cases first, then Teams, Zoom and general layouts. Then write `transcript.js` and `speaker-words.js`. Feature 1's `lines.test.js` must still pass unchanged.
4. **Tests first for number flags.** `test/numbers.test.js` (validation §3), starting with the four real errors. Then write `rules/numbers.js`, `number-words.js` and `reasons.js`. Order: figures, number words, ordinals, dates and times, days and months, exceptions, *-teen/-ty* reading, prices, codes, broken numbers, pointer.
5. **Display.** Update `app.js` and `styles.css`.
5b. **Two levels, summary line and printing** (added 2026-12-27). Tests first for `level` on each flag (validation 3.46–3.49), then the rule, then the page: level labels, borders, underlines, the summary line with links, and print styles.
5c. **To do next (Mary, 2026-12-27):** when a sentence has only one flag and it looks wrong, show the *Looks wrong* label once (the sentence's marker), not again on the flag in the list. Update R55, add a test, then build it before task group 6.
6. **Page check.** Add the validation §4 scenarios to `scripts/check-page.js`, including the summary line, levels and print view (4.12–4.16). Feature 1 scenarios that assumed one item per pasted line are updated to expect one item per sentence.
7. **Flag count report.** Write `scripts/count-flags.js`, run it over `samples/`, record the results in validation §5 and report them to Mary.
8. **Run everything.** `npm test`, `npm run check:page`, `npm run count:flags`.
9. **Manual check (Mary).** Validation §6.
10. **Wrap up.** Tick off the roadmap "done when", write the changelog entry (shown to Mary first), commit, and open a PR to `main`.

## Risks and notes

- **Noise.** Flagging every number, date, day and month name will flag many sentences in meetings about schedules and budgets. The real export is almost all numbers, so expect most of its sentences to be flagged. The count report shows how many. Feature 9 (sensitivity setting) is where noise can be reduced.
- **Sentence splitting.** Transcribers punctuate unreliably. A missing full stop makes one long sentence, and a stray one splits a sentence in two. Neither changes any words, and every number is still flagged. Only the size of the item changes.
- **Price warning.** The rule (R42) will sometimes name a decimal reading for a real whole-pound price (*£450* → "This could be £4.50, with the decimal point missing"). The wording is hedged, and the reader decides.
- **Speaker guessing.** The name rules will sometimes miss a real speaker. That's the safe way round: the words stay in the spoken text and are still checked.
- **Other export formats.** The Teams and Zoom samples are based on layouts these tools are known to produce. A real export from each is the test that counts. Google Meet exports may also contain lines that Mary's sample didn't have, such as a title or date line at the top. Those stay as spoken text (R14) until we see them.
