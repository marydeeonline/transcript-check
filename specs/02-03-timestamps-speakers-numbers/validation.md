# Features 2 + 3: Read timestamps and speakers, and flag numbers — Validation

How we'll know it works. Sections 1–5 are automated, and Claude can run them itself. Section 6 is a manual check for Mary.

| Command | Covers |
|---|---|
| `npm test` | §1 reading the transcript, §2 sentences, §3 number flags, plus Feature 1's tests |
| `npm run check:page` | §4 real page in headless Chrome, plus Feature 1's scenarios |
| `npm run count:flags` | §5 how much gets flagged in each sample |

All tests must pass before the feature is called done. §5 is a report, not a pass or fail.

## 1. Reading the transcript — unit tests

`parseTranscript(text)` returns `{ details, lines }`.

### 1a. Google Meet (first priority)

| # | Input | Expected | Req |
|---|---|---|---|
| 1.1 | `samples/google-meet-real-export.txt` | `details.attendees` is `["Mary Dee"]`; `Attendees`, `Transcript` and `Meeting ended after 00:01:42 👋` are in `details`, not in `lines` | R1, R2 |
| 1.2 | Same file | every line has speaker `Mary Dee`, timestamp null; the sentences match `samples/expected/google-meet-real-export.json` exactly | R19, R20 |
| 1.3 | Same file | no flag anywhere comes from export details (in particular not `00:01:42`) | R2, R30 |
| 1.4 | `Attendees` appearing mid-transcript, or with no later `Transcript` line | stays as spoken text | R3, R14 |
| 1.5 | `Meeting ended after 00:01:42` that is not after the last paragraph of speech | stays as spoken text, and its time is flagged | R3, R7 |
| 1.5a | `samples/google-meet-real-export-with-times.txt` | the title `Meeting Dec 27, 2026 at 13:25 GMT - Transcript` and `Transcription ended after 00:01:54` are in `details`, not in `lines` | R1, R2 |
| 1.5b | Same file | the four time lines are not shown as items; every sentence in a paragraph has that paragraph's time (`00:00:08`, `00:00:30`, `00:00:49`, `00:01:11`) and speaker `Mary Dee`; sentences match `samples/expected/google-meet-real-export-with-times.json` | R15, R20 |
| 1.5c | Same file | no flag comes from the title's date and time, the paragraph times or the closing duration | R2, R30 |
| 1.5d | `samples/google-meet-made-up-note.txt`: a made-up G2 export with the note *"This editable transcript was computer generated and might contain errors. People can also change the text after it was created."* on the line after `Transcription ended after …` | the note is in `details`; the same words placed inside a paragraph stay in the speech | R1, R3 |

### 1b. Teams, Zoom and general layouts

| # | Input | Expected | Req |
|---|---|---|---|
| 1.6 | Teams heading `Sarah Jones   0:03` then two speech lines | both get speaker and `0:03`; heading not shown | T1, R15 |
| 1.7 | `0:0:3.0 --> 0:0:5.4`, then `Sarah Jones`, then speech | speaker and timestamp `0:0:3.0` | T2, R4, R6 |
| 1.8 | `WEBVTT`, `1`, `00:00:04.120 --> 00:00:07.000`, `Sarah Jones: Morning.`, … | `WEBVTT` and block numbers not shown; numbering has no gaps | Z1, R18 |
| 1.9 | `[Sarah Jones] 10:14:32` then speech | heading read correctly | Z2 |
| 1.10 | `[00:14:32] Sarah Jones: We've moved it.` | speaker, timestamp `00:14:32`, spoken `We've moved it.` | L1, R5, R26 |
| 1.11 | `Sarah Jones 00:14:32: We've moved it.` | same | L2 |
| 1.12 | Three lines starting `00:14:32 …`, `00:14:40 …`, `00:14:51 …` | timestamps read, speaker null | L4, R8 |
| 1.13 | One line `14:30 works for me.` with no other timestamps | timestamp null; `14:30` stays in spoken | R7, R8 |
| 1.14 | Heading, then a line with its own `Tomasz Nowak:` | that line's speaker is `Tomasz Nowak` | R15 |
| 1.15 | Heading followed straight by another heading | first heading shown as an item with empty spoken text | R16 |
| 1.16 | `Sarah: Hello.` then `And another thing.` | second line speaker null | R17 |
| 1.17 | `Zoë O'Brien:`, `Jean-Luc van der Berg:`, `李明:`, `Sarah Jones (Guest):`, `Speaker 1:`, `Unknown Speaker:` | each recognised as a speaker | R10, R11 |
| 1.18 | `Note: …`, `Action item: …`, `Agenda item 3: …`, `So: …`, `Monday: …`, a 6-word label | speaker null, whole line spoken | R10, R12, R14 |
| 1.19 | `[inaudible] we can do that`, and `Sarah Jones` alone not after a time heading | stay in spoken text | R13 |
| 1.20 | Each made-up sample | every item has the expected speaker and timestamp (hand-written list per sample) | all |
| 1.21 | Feature 1 cases (blank lines, line endings, empty input, inner spacing) | still hold | R28 |
| 1.22 | Pure, and imports in Node without `document`/`window` | — | C2 |

## 2. Sentences — unit tests

| # | Input | Sentences | Req |
|---|---|---|---|
| 2.1 | `We asked for £50,000 and the board approved 15. So, we've got £15,000 to spend.` | 2 sentences, split after `15.` | R21 |
| 2.2 | `The price is £40.50 each. It was 1.5m last year.` | 2 sentences; no split inside `£40.50` or `1.5m` | R22 |
| 2.3 | `We start at 3.30pm. Then lunch.` | 2 sentences | R22 |
| 2.4 | `Dr. Shah agreed, e.g. the venue. Mr. Nowak didn't.` | 2 sentences (after `venue.`) | R22 |
| 2.4a | `No. We can't.` and `It is item No. 5 on the list.` | 2 sentences; 1 sentence | R22 |
| 2.5 | `Is it done? Yes! Great…  Thanks.` | 4 sentences | R21 |
| 2.6 | `He said "fine." Then left.` | 2 sentences; the closing quote stays with the first | R21 |
| 2.7 | `approved 15. 17 of those were late.` | 2 sentences (a digit starts a sentence) | R21 |
| 2.8 | `It's now.The end` | 1 sentence (no space) | R24 |
| 2.9 | A line with no full stop | 1 sentence | R24 |
| 2.10 | Every sample paragraph | splits into exactly the sentences in `samples/expected/`, and joining them with the spaces between them gives the original paragraph back | R23 |
| 2.11 | Inner spacing `we  can't   do it.` | kept exactly | R23, R28 |

## 3. Number flags — unit tests

### 3a. Real errors from Mary's exports (first priority)

3.1–3.4 run on **both** Google Meet exports and must give the same flags and reasons. Only the pointer differs.

| # | Sentence | Expected | Req |
|---|---|---|---|
| 3.1 | `The price is £4050 per person.` | `£4050` flagged; reason starts *"This could be £40.50, with the decimal point missing."* then names forty/fourteen and fifty/fifteen with *also*; `alternative` is `£40.50` | R39, R41a, R42 |
| 3.2 | `Last year it was 1450.` (after 3.1) | `1450` flagged; reason starts *"This could be £14.50, with the decimal point missing."* then names fourteen/forty and fifty/fifteen with *also*; `alternative` is `£14.50` | R41a, R42a, R42b |
| 3.3 | `If you can't get in ring extension 407, one more thing.` | `407` flagged: *"A digit may be missing, especially if someone said 'double' or 'triple'. Check the number."*; no price warning; `one more thing` not flagged | R43a, R35 |
| 3.4 | `If it's more than£,300, it goes to Thomas.` | `£,300` flagged with the broken-number opening (*"a digit may be missing"*) | R43b |
| 3.4a | Pointers for 3.1–3.4 in the export with times | *"Listen from 00:00:49 …"* for `£4050` and `1450`, *"from 00:01:11"* for `407`, *"from 00:00:30"* for `£,300`, each quoting its sentence start and naming Mary Dee | R44 |
| 3.5 | Every flag in both real exports | matches the expected-results file for that export (excerpt, reason, pointer) | all |

### 3b. What gets flagged

| # | Spoken text | Flags (excerpts) | Req |
|---|---|---|---|
| 3.6 | `We spent £15,000, about 30%, and 1.5m views.` | `£15,000`, `30%`, `1.5m` | R31, R37 |
| 3.7 | `Use the Q3 figures and Covid-19 rules.` | `Q3`, `19` (or `Covid-19`) | R31 |
| 3.8 | `Forty-two, out of a possible sixty.` | `Forty-two`, `sixty` | R32 |
| 3.9 | `one hundred and fifty`, `two and a half`, `zero`, `nought`, `nil`, `a dozen`, `twice` | one flag each | R32 |
| 3.10 | `the first quarter`, `the 3rd item`, `thirteenth`, `double five` | one flag each | R33, R37 |
| 3.11 | `we could double the budget` | no flag | R33 |
| 3.12 | `Thursday the 14th of January` | two flags: `Thursday`, `14th of January` | R34 |
| 3.13 | `14 March 2027`, `14/03/2027`, `2027-03-14`, `30th of June` | one flag each, the whole date | R34, R37 |
| 3.14 | `by Friday`, `in June`, `in May`, `since March` | flagged | R34 |
| 3.15 | `May I ask?`, `we may go`, `they march on` | no flag | R34 |
| 3.16 | `at 2:30`, `3pm`, `three o'clock`, `in 2017` | one flag each | R34 |
| 3.17 | `no one`, `someone`, `One more thing.`, `one last thing`, `one other thing`, `the one thing I need`, `one thing I'd add`, `first of all`, `just a second` | no flags | R35 |
| 3.18 | `one more trainer`, `one hundred`, `one pound`, `the first session` | flagged | R29 |
| 3.19 | `a couple of`, `a few`, `several` | no flags | R36 |
| 3.20 | Speaker `Speaker 1`, timestamp `00:14:32`, spoken `Thanks.` | no flags | R30 |
| 3.21 | Every heading, timestamp, block number and export detail in every sample | 0 flags from them (success measure 2) | R30 |

### 3c. Reasons

| # | Excerpt | Reason | Req |
|---|---|---|---|
| 3.22 | `42`, `forty-two`, `45`, `£1.5m`, `4.15`, `2026` | number opening, "Check the figure." | R38, R41 |
| 3.23 | `15`, `£15,000`, `15k`, `115`, `£40`, `forty thousand`, `£1,300`, `1950`, `2030` | names the right pair(s), "Check which was said." | R39, R41a |
| 3.24 | `£13.50`, `14:30` | both pairs named | R41a |
| 3.25 | `room 115` | *"Fifteen and fifty sound alike, and a digit may be missing. Check the number."* | R39, R43a |
| 3.26 | `the 13th`, `the 30th`, `30th of June`, `June 30`, `thirteenth of May`, `30/06/2027` | thirteenth/thirtieth pair | R40 |
| 3.27 | `14th of January`, `the 19th.`, `by the 14th of`, `14/03/2027`, `14th of March 2017` | date opening, no pair | R40 |
| 3.27a | `the 3rd of March`, `21st of May` | date opening | R40 |
| 3.27b | `the 14th item`, `fifteenth place` | fourteenth/fortieth and fifteenth/fiftieth pairs (not dates) | R39, R40 |
| 3.27c | Real exports: `30th of June` and `the 13th` | both get the thirteenth/thirtieth pair | R40 |
| 3.28 | `Friday`; `Tuesday`, `Thursday` | day opening; Tuesday/Thursday opening | R38 |
| 3.29 | `June` | date opening | R38 |
| 3.30 | `$.50`, `,300`, `1,30`, `15,0000` | broken-number opening | R43b |
| 3.31 | `1,50,000` | not broken: normal number reason (with the fifty/fifteen pair) | R43b |

### 3d. Prices with no decimal point

| # | Text | Price warning? | Req |
|---|---|---|---|
| 3.32 | `£450` | yes, *£4.50* | R42a, R42b |
| 3.33 | `£1300`, `£4000` | no (ends in 00) | R42a |
| 3.34 | `£15,000`, `£40.50` | no (has a comma or point) | R42a |
| 3.35 | `It costs 450 each.` | yes, *4.50* (no currency sign) | R42a, R42b |
| 3.36 | `We had 450 replies.` with no money in it or the sentence before | no | R42a |
| 3.37 | `The price went up in 2019.` | no (year) | R42a |
| 3.38 | Every price reason | starts *"This could be …, with the decimal point missing."*; never "should be" or "was" | R42a, R42c |

### 3e. Every flag

| # | Check | Expected | Req |
|---|---|---|---|
| 3.39 | Every flag in every test and sample | non-empty reason; `type` is `number`; `source` is `rules`; `alternative` set only by the price rule (success measure 3) | R38–R42, C7 |
| 3.40 | Every flag | `start`/`end` mark exactly the excerpt; `lineIndex`, `speaker` and `timestamp` match the sentence | C7 |
| 3.41 | Every flag | pointer quotes the first six words of the sentence exactly, with "…" if longer | R44, R45 |
| 3.42 | Pointers for all four combinations (time and speaker, time only, speaker only, neither) | wording as in R44; with a time it always says "from" | R44, R46 |
| 3.43 | In every sample, each sentence with a figure, number word, ordinal or date (hand-written list) | flagged (success measure 2, numbers part) | R29 |
| 3.44 | 5,000-line transcript: read, split and flag | under 500 ms in Node | C9 |
| 3.46 | Broken numbers and prices with a decimal reading | `level` is `looks-wrong` | R52 |
| 3.47 | Every other flag, including codes such as `407` | `level` is `worth-checking` | R53 |
| 3.48 | Both real exports | `£,300`, `£4050` and `1450` look wrong; the other 22 flags are worth checking | R52, R53 |
| 3.49 | Every reason | never says "is wrong" or "was wrong" | R54 |

## 4. Real page — automated (`npm run check:page`)

Feature 1's scenarios stay, updated to expect one item per sentence. Scenario 3.15 changes to: text with no numbers or dates shows no flags.

| # | Scenario | Expected | Req |
|---|---|---|---|
| 4.1 | Paste the real Google Meet export | "From the export" area shows the attendee and the meeting length; numbered items are sentences, each showing `Mary Dee` | R2, R19, R25 |
| 4.2 | Same | `£4050` highlighted; its flag reads the price warning and a pointer quoting the sentence start | R42, R44, R48, R49 |
| 4.2a | Paste the Google Meet export with times | title and closing line in "From the export"; each sentence shows `Mary Dee` and its paragraph time; the `£4050` pointer says *"Listen from 00:00:49"* | R2, R15, R44 |
| 4.3 | Paste the Teams heading sample | speaker and time shown on each sentence; heading not numbered | R15, R25 |
| 4.4 | A mix of sentences with and without speaker and time | no empty gaps where they're missing | R25 |
| 4.5 | A flagged sentence | marker includes text, not colour alone; highlight has an underline | R47, R48 |
| 4.6 | A sentence with no numbers | shown, no marker, no flag list | R50 |
| 4.7 | Paste `<img src=x onerror="window.__pwned=1"> costs £15` | shown literally, `£15` highlighted, `window.__pwned` undefined, no `<img>` created | C5 |
| 4.8 | Screen-reader text | each flagged sentence states its flag count; reasons are real text | R51 |
| 4.9 | 5,000-line transcript with numbers on many lines | shown with flags in under 2 s (target 1 s) | C9 |
| 4.10 | Network | no requests other than to the local server | C4 |
| 4.11 | 320px-wide window with a long flagged sentence | no sideways scrolling | Feature 1 |
| 4.12 | Paste the export with times | summary line reads *Looks wrong: 3* with links to `£,300` (sentence 8), `£4050` (sentence 19), `1450` (sentence 20), then *Worth checking: 22* | R58, R59 |
| 4.13 | Follow each summary link | moves to the right sentence and gives it focus | R59 |
| 4.14 | Sentences with a *Looks wrong* flag | label says *Looks wrong*; thicker border than *Worth checking* sentences; wavy underline on its words | R55, R56 |
| 4.15 | Text with no numbers | summary says *Nothing to check: no numbers or dates found.* | R60 |
| 4.16 | Print view (emulated) | labels are dark text with a border; highlights keep their underline; flagged sentences keep their borders | R62 |

## 5. Flag count report (`npm run count:flags`)

For each sample in `samples/`, the script prints:
- sentences shown, and sentences with at least one flag, with the share (e.g. "18 of 40 sentences, 45%");
- total flags, and flags per 100 words;
- flags by kind (number, sound-alike, date, time, day, Tuesday/Thursday, code, broken, with price warning).

Claude reports these numbers to Mary when the feature is tested, so she can judge whether it flags too much. They come from samples, so they are **never** reported as success measures 6–8.

*Results: to be filled in when built.*

## 6. Manual check (about 5 minutes, Mary)

Run `npm start` and open the URL it prints.

- [ ] Paste your Google Meet export without times. Attendees and "Meeting ended…" appear above the transcript, not as speech. Each sentence is numbered and shows your name. No words have changed.
- [ ] Paste your Google Meet export with times. The title and "Transcription ended…" appear above the transcript. Each sentence shows its paragraph's time, and the pointers say "Listen from…".
- [ ] The four real errors (£4050, 1450, 407, £,300) are flagged, and their reasons make sense to you.
- [ ] The pointers ("Ask Mary Dee, or find the sentence starting…") are useful for finding the place in the recording.
- [ ] Paste the Teams and Zoom samples. Speakers and times appear at the start of each sentence.
- [ ] Using only the keyboard: Tab to the box, paste, Tab to Check, press Enter. Results appear.
- [ ] Optional: with VoiceOver on (Cmd+F5), a flagged sentence's speaker, flag count and reasons are read out.

## Roadmap "done when"

| Roadmap criterion | Proven by |
|---|---|
| Lines with and without timestamps or speakers display correctly, with tests for each format | 1.1–1.22, 4.1, 4.3, 4.4 |
| A sample transcript's number lines are flagged, and timestamps themselves are not | 3.1–3.21, 3.43, 4.2 |
| Every *-teen* / *-ty* number gets the sound-alike reason | 3.23–3.26, 3.27b, 3.27c |
| Tested with a real export | 1.1–1.3, 1.5a–1.5c, 3.1–3.5, manual check §6 |
