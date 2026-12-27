# Features 2 + 3: Read timestamps and speakers, and flag numbers — Requirements

Roadmap item: Phase 1, Features 2 and 3, built together (one spec, one branch, one merge).

Roadmap "done when":
- lines with and without timestamps or speakers both display correctly, with tests for each format;
- a sample transcript's number lines are flagged, and timestamps themselves are not;
- every *-teen* / *-ty* number gets the sound-alike reason.

Before it's finished: test with a real export. **Done in part:** Mary's two real Google Meet exports (her reading of the same made-up script) are saved as `samples/google-meet-real-export.txt` (no times) and `samples/google-meet-real-export-with-times.txt` (times), and both are test cases below.

Decisions agreed with Mary on 2026-12-27 are built in. Points still open are listed at the end.

---

## Part A: Reading the transcript (Feature 2)

### Formats, in order of priority

1. **Google Meet** (from Mary's two real exports), both with and without times.
2. **Teams.**
3. **Zoom.**
4. **General layouts** that any tool might produce.

| # | Format | What it looks like |
|---|---|---|
| G1 | Google Meet, no times | `Attendees`, then one attendee name per line, then `Transcript`. Then each turn is one long paragraph starting `Name:`, with no times. It ends with `Meeting ended after 00:01:42` (sometimes followed by an emoji). |
| G2 | Google Meet, with times | A title line such as `Meeting Dec 27, 2026 at 13:25 GMT - Transcript`. Then a time such as `00:00:49` on its own line, above the `Name:` paragraph it belongs to. It ends with `Transcription ended after 00:01:54`, followed on the next line by the note *"This editable transcript was computer generated and might contain errors. People can also change the text after it was created."* |
| T1 | Teams heading | `Sarah Jones   0:03` on its own line, speech underneath |
| T2 | Older Teams | `0:0:3.0 --> 0:0:5.4`, then `Sarah Jones` on its own line, then speech |
| Z1 | Zoom subtitle-style | `WEBVTT`, then numbered blocks: `12`, then `00:00:04.120 --> 00:00:07.000`, then `Sarah Jones: speech` |
| Z2 | Zoom saved transcript | `[Sarah Jones] 10:14:32` on its own line, speech underneath |
| L1 | Timestamp, speaker, colon, speech | `[00:14:32] Sarah Jones: We've moved it.` |
| L2 | Speaker, timestamp, colon, speech | `Sarah Jones 00:14:32: We've moved it.` |
| L3 | Speaker, colon, speech (no time) | `Sarah Jones: We've moved it.` (also used by G1 and Z1) |
| L4 | Timestamp, speech (no speaker) | `00:14:32 We've moved it.` |
| L5 | Speech only | `We've moved it.` |
| H | Other headings | speaker and time on their own line, in either order; time on its own line; `Sarah Jones:` on its own line |

### Export details (not speech)

- **R1.** In a Google Meet export, these are **export details, not speech**:
  - the title line, which holds the meeting's date and time, e.g. `Meeting Dec 27, 2026 at 13:25 GMT - Transcript`;
  - the `Attendees` heading, the attendee names listed after it, and the `Transcript` heading;
  - the closing line, `Meeting ended after` or `Transcription ended after` plus a duration (and anything after it on that line, such as an emoji);
  - the computer-generated note: *"This editable transcript was computer generated and might contain errors. People can also change the text after it was created."*
- **R2.** Export details are shown in a small "From the export" area above the transcript, exactly as pasted. They are not numbered and not flagged. The date and time in the title and the duration in the closing line are never flagged.
- **R3.** These lines are only treated as export details in these positions. Anywhere else, the same words stay in the spoken text (R14).
  - **Title:** the first non-blank line, ending in ` - Transcript`.
  - **Attendee list:** `Attendees` as the first non-blank line (or straight after the title) and a later `Transcript` line, with the names between them.
  - **Closing line:** after the last paragraph of speech.
  - **Computer-generated note:** a line that says exactly the wording above, straight after the closing line, or anywhere after the last paragraph of speech. The same words inside a paragraph stay in the speech.

### Timestamps

- **R4.** A timestamp is a time written as hours:minutes:seconds or minutes:seconds, with one or two digits in each part (`00:14:32`, `0:14:32`, `14:32`, `0:03`, `0:0:3`). Minutes and seconds after the first part must be below 60.
- **R5.** A timestamp may have fractions of a second (`00:14:32.120`, `00:14:32,120`, `0:0:3.0`), and may sit in square or round brackets.
- **R6.** A time range (`00:14:32 --> 00:14:35`, `00:14:32 - 00:14:35`) is one timestamp. Its start time is used and shown.
- **R7.** A time is only a timestamp when it is at the **start of a line**, or **straight after the speaker's name**. A time anywhere else (e.g. "the meeting is at 2:30") is something someone said: it stays in the spoken text and is flagged.
- **R8.** A time at the start of a line *with no speaker name* counts as a timestamp only if at least two other lines also start with a timestamp. Otherwise it stays in the spoken text and is flagged. One exception: in a Google Meet export with a title line (G2), a time on its own line directly above a `Name:` paragraph always counts, even when the meeting has only one paragraph.

### Speakers

- **R9.** A speaker label is text that looks like a name, in one of the positions in the formats table: before a colon at the start of a line, next to a timestamp, or on its own line in a heading.
- **R10.** Text "looks like a name" when all of these are true:
  - it is 1 to 4 words and no more than 40 characters;
  - each word starts with a capital letter, except small name words such as *de, van, von, der, da, di, le, la, bin, al*. Words in scripts with no capital letters (e.g. Chinese, Arabic, Hindi) are accepted, so international colleagues' names are recognised too;
  - it has no digits, except in generic labels (R11);
  - it is not on the never-a-speaker list (R12).
  Apostrophes, hyphens and accented letters are allowed (*O'Brien, Jean-Luc, Zoë*). A short note in round brackets after the name, such as *(Guest)*, is kept as part of the speaker.
- **R11.** Generic labels count as speakers: *Speaker 1*, *Participant 3*, *Guest*, *Guest 2*, *Unknown Speaker*, *Interviewer*, *Interviewee*, *Moderator*, *Host*.
- **R12.** Some words are never speakers: *Note, Action, Action item, Agenda, Summary, Decision, Question, Answer, Q, A, Re, Subject, Date, Time, Attendees, Transcript, Next steps, Update, Reminder, Item, Point, Step, Option*, common sentence starters (*So, Well, Also, OK, Okay, Yes, No, Right, Now, Basically, However*), day names and month names. The list sits in one place where it can be edited.
- **R13.** A name on its own line with no time and no colon is not a heading, except straight after a time heading (T2) or in the Google Meet attendee list (R1). Words in square brackets on their own (*[inaudible]*, *[laughter]*) are never speakers.
- **R14. If in doubt, it stays in the spoken text.** When the rules don't clearly say something is a speaker, a timestamp or an export detail, it is left in the spoken text, shown and checked like any other words. Words are never hidden or removed.

### Headings and block numbers

- **R15.** A heading is not shown as a numbered item. Its speaker and timestamp apply to the speech below it, until the next heading. If a line under a heading has its own speaker or timestamp, its own one is used. In Google Meet (G2), the time on its own line is a heading for the `Name:` paragraph below it. The blank lines between them don't matter.
- **R16.** A heading with no speech after it is shown as an item of its own, with its speaker and time and no spoken text, so nothing disappears.
- **R17.** In a "Name: speech" transcript, a line without a label has no speaker. The previous speaker is not carried down. Carrying down only happens from headings.
- **R18.** A block number (a line with only digits, straight before a time heading, as in Zoom) is not speech. It is not flagged and not shown. Neither is a first line that says exactly `WEBVTT`.

### Sentences

- **R19.** Speech is split into **sentences**. Each sentence is one numbered item, and flags belong to sentences, not to whole paragraphs or pasted lines. This applies to every format, so a pasted line with two sentences becomes two items.
- **R20.** Every sentence keeps the speaker and timestamp of the paragraph or line it came from. A timestamp marks where that paragraph or line **starts**, not where each sentence is.
- **R21.** A sentence ends after `.`, `!`, `?` or `…` (plus any closing quote or bracket straight after it), when that is followed by a space and then the start of a new sentence: a capital letter, a digit, a currency sign, an opening quote or bracket, or a letter from a script without capitals.
- **R22.** These are **not** sentence ends:
  - a full stop between digits: decimal points, times and dates (*£40.50*, *1.5m*, *3.30pm*, *14.03.2027*). They have no space after them, so they never split;
  - a full stop followed by a lower-case letter (*"e.g. the venue"*);
  - common abbreviations (*Mr, Mrs, Ms, Dr, Prof, St, vs, etc, e.g, i.e, approx, ext, Ltd, Inc*, the short month names) and single capital initials (*J. Smith*). The list sits in one place where it can be edited.
  - *No.* before a number (*"item No. 5"*). Anywhere else *No.* is an answer and does end a sentence (*"No. We can't."*).
- **R23. No words change.** Each sentence is an exact piece of the original text, punctuation included. Only the spaces *between* sentences are left out. Putting the sentences of a paragraph back together, with the spaces that were between them, gives back the original paragraph exactly. (In the samples that is always a single space.)
- **R24.** A line with no sentence ending is one sentence. A missing space after a full stop (*"now.The"*) is not split.

### Display

- **R25.** Each numbered sentence has a small area at its start for the speaker and the timestamp, kept visually apart from the spoken words. With neither, the area is empty and takes no space.
- **R26.** The speaker's colon and a timestamp's brackets are not repeated in the spoken text.
- **R27.** Screen readers read the speaker and timestamp before the speech.
- **R28.** Feature 1 still holds: blank lines are ignored, numbering has no gaps, spacing inside a sentence is kept exactly as pasted, and an empty paste shows the friendly message.

---

## Part B: Flag numbers (Feature 3)

### The main rule

- **R29. Every number and every date gets flagged.** The only exceptions are words that aren't being used as numbers (R35).
- **R30.** Only spoken text is checked. Speaker labels, timestamps, headings, block numbers and export details are never flagged.

### What counts as a number or date

- **R31. Figures.** Any digit in the spoken text, with what belongs to it: currency signs, commas, decimal points, *%*, ordinal endings (*14th*), and short multipliers (*15k, £1.5m, £2bn*). Figures inside words count too (*Q3, Covid-19*).
- **R32. Number words.** *zero, nought, nil, one … nineteen, twenty … ninety, hundred, thousand, million, billion, trillion, dozen, half, quarter, twice*. A number written over several words is one flag (*forty-two*, *one hundred and fifty*, *two and a half*).
- **R33. Ordinals**, as figures (*3rd, 14th*) or words (*first, second, third … thirteenth … thirtieth*), when used as numbers. ***double* and *triple*** followed by a number (*double five*) are one flag.
- **R34. Dates and times.**
  - Dates with a day number: *14th of January*, *January 14*, *14 March 2027*, *14/03/2027*, *2027-03-14*.
  - Day names on their own (*Monday … Sunday*, any case). A day name next to a date (*"Thursday the 14th of January"*) is **its own flag**, separate from the date, so that it keeps its own reason.
  - Month names on their own. *May*, *March* and *August* count only with a capital letter. *May* and *March* at the start of a sentence count only when a day number or year is next to them (*"May I ask…"* is not flagged).
  - Clock times said in the speech (*2:30*, *3pm*, *three o'clock*) and years (*2027*, *twenty twenty-seven*).
- **R35. Not numbers (exceptions).** *no one, someone, anyone, everyone, the one, this one, that one, which one, each one, every one, one another, one more thing, one last thing, one other thing, one thing (as in "the one thing I need", "one thing I'd add"), first of all, at first, just a second, wait a second*. In these, *one* isn't really being used as a number. The list sits in one place where it can be edited. Anything not on the list is flagged, so *"one more trainer"* and *"one hundred"* still are.
- **R36.** Vague amounts (*a couple, a few, several, many*) are not numbers. Neither is *once*, which usually means "when" (*"once we've signed"*).

### One flag per number

- **R37.** Each number or date in a sentence gets its own flag. Words that make up one number or date form one flag (*£15,000*, *the 14th of March 2027*, *first quarter*).

### Reasons

Every flag has a plain-language reason. A reason is built from up to three parts, in this order:

1. **What kind of thing it is, or the sound-alike pair** (R38–R40).
2. **An added warning**, when one applies: at present only the price warning (R42).
3. **What to check**, ending the reason.

- **R38. Opening by kind:**
  - number: *"Numbers are easily misheard, and a wrong number still reads naturally."*
  - date (with a day number, and month names): *"Dates are easily misheard, and a wrong date still reads naturally."*
  - time: *"Times are easily misheard, and a wrong time still reads naturally."*
  - day: *"Days of the week can be misheard."*
  - Tuesday or Thursday: *"Tuesday and Thursday sound alike."*
  - code (R43a): *"A digit may be missing, especially if someone said 'double' or 'triple'."*
  - broken number (R43): *"This number looks broken: a digit may be missing."*
- **R39. *-teen* / *-ty* sound-alike.** When a number, said aloud, contains a *-teen* (13–19) or a round ten (30, 40 … 90), the opening names the pair instead: *"Fifteen and fifty sound alike."* With more than one pair: *"Forty and fourteen sound alike, and so do fifty and fifteen."* Ordinals name the ordinal pair (*"Thirteenth and thirtieth sound alike."*). Codes with a sound-alike are kept short: *"Fifteen and fifty sound alike, and a digit may be missing. Check the number."*
- **R40. Day numbers in dates.**
  - **The 13th and the 30th always get the sound-alike pair** (*"Thirteenth and thirtieth sound alike. Check which was said."*), with or without a month, because both are real dates: *"the 13th"*, *"30th of June"*, *"June 30"*, *"thirtieth"*, *30/06/2027*.
  - **The 14th to the 19th get the date opening**, with no pair, when they are a date: next to a month (*"14th of January"*, *14/03/2027*), or on their own after *the* and followed by punctuation, the end of the sentence or *of* (*"by the 14th."*). The *-ty* partners (the 40th … the 90th) can't be dates.
  - Other days of the month (1st–12th, 20th–29th, 31st) get the date opening.
  - A year inside a date gets no pair of its own (*14th of March 2017* has one flag with the date opening).
  - An ordinal that isn't a date (*"the 14th item"*, *"fifteenth place"*) follows R39.
- **What to check**, at the end: *"Check the figure."* (numbers, broken numbers), *"Check the number."* (codes), *"Check the date."*, *"Check the time."*, *"Check the day."*, or *"Check which was said."* when a sound-alike pair is named.

Examples:
- *"£4050"* → *"This could be £40.50, with the decimal point missing. Forty and fourteen also sound alike, and so do fifty and fifteen. Check which was said."*
- *"407"* after *extension* → *"A digit may be missing, especially if someone said 'double' or 'triple'. Check the number."*
- *"115"* after *room* → *"Fifteen and fifty sound alike, and a digit may be missing. Check the number."*

### How far the *-teen* / *-ty* rule reaches

- **R41a.** A number is checked in the groups it is said in:
  - amounts in groups of three digits (*15,000* → "fifteen thousand", *115* → "a hundred and fifteen", *£40m* → "forty million", *15k* → "fifteen thousand");
  - **every four-digit whole number is also read in pairs**, with or without a comma (*1450* → "fourteen fifty", *£4050* → "forty fifty", *£1,300* → "thirteen hundred", *1950* → "nineteen fifty", *2030* → "twenty thirty"); 2000–2009 are read as "two thousand and five";
  - pence and cents as a group of their own (*£13.50* → both pairs);
  - clock times as hours and minutes (*2:30* → "two thirty", *14:30* → both pairs);
  - other decimals digit by digit after the point (*4.15* → only the 4 counts);
  - numbers starting with 0 digit by digit.
- **R41b.** A round ten counts only when no units digit follows it: *40* and *forty thousand* get the pair, *45* and *forty-five* do not.

### Prices with no decimal point (an exception to "reason only")

Transcribers often drop the decimal point when a price is said as "forty fifty", so *£40.50* becomes *£4050*. Here, and only here, the reason names the other reading. The mission has been updated to allow it.

- **R42a.** A price with no decimal point gets a reason that puts the other reading **first**: *"This could be £40.50, with the decimal point missing."* Any sound-alike pairs follow with *also* (*"Forty and fourteen also sound alike, and so do fifty and fifteen."*), and it ends *"Check which was said."* The flag's `alternative` is `£40.50`. This happens when all of these are true:
  - it has 3 or 4 digits, no comma and no decimal point;
  - it doesn't end in *00* (*£1300* is said "thirteen hundred", not "thirteen pounds");
  - it has a currency sign (*£4050*), **or** it has no currency sign but the same sentence or the one before mentions money: a currency amount or a price word (*price, cost, costs, pay, paid, fee, charge, per person, each, pounds, dollars, euros, pence, quid*). A plain number from 1900 to 2099 with no currency sign is taken as a year and doesn't get this warning.
- **R42b.** The other reading puts the point before the last two digits (*£4050* → *£40.50*, *£450* → *£4.50*). It uses the currency sign of the number itself, or else of the nearest amount in the same or previous sentence (*1450*, after "The price is £4050 per person", → *£14.50*). With no currency anywhere, there is no sign (*14.50*).
- **R42c.** The wording is always "could be", never "should be" or "was". The number in the transcript is never changed.

### Codes and broken numbers

- **R43a. Codes.** A number straight after a code word (*extension, ext, room, phone, number, code, PIN, reference, ref, account, order, flight*) is a code. Its reason is short: *"A digit may be missing, especially if someone said 'double' or 'triple'. Check the number."* With a sound-alike: *"Fifteen and fifty sound alike, and a digit may be missing. Check the number."* A code never gets the price reading. The list of code words sits in one place.
- **R43b. Broken numbers** get the broken-number opening (R38) instead of the normal one:
  - a currency sign followed directly by a comma or full stop (*£,300*, *$.50*);
  - a number that starts with a comma (*,300*);
  - comma groups of the wrong length (*1,30*, *15,0000*, *1,,300*). Indian-style groups (*1,50,000*) are valid and are not broken.

### Where to check

- **R44.** Each flag ends with a pointer that quotes the first few words of the sentence. It also gives the time to listen **from** and the speaker, when they are known. The time is where the paragraph starts (R20), so the pointer says "from":
  - time and speaker: *Listen from 00:00:49 for the sentence starting "The price is £4050 per person.", or ask Mary Dee.*
  - time only: *Listen from 00:00:49 for the sentence starting "…".*
  - speaker only: *Ask Mary Dee, or find the sentence starting "We asked for £50,000 and…" in the recording.*
  - neither: *Find the sentence starting "We asked for £50,000 and…" in the recording.*
- **R45.** The quote is the first six words of the sentence exactly as written, followed by "…" if the sentence is longer. Short sentences are quoted whole.
- **R46.** This covers the four combinations that Feature 6 asks for, so **Feature 6 is marked done when this feature merges**. The wording is checked when we test with readers.

### Display

- **R47.** A flagged sentence has a visible marker that doesn't depend on colour alone: a label with its level, *Looks wrong* or *Worth checking* (R52), and a border.
- **R48.** The words that triggered each flag are highlighted in the sentence, with an underline as well as a colour.
- **R49.** The flags are listed under the sentence, in order, each with its excerpt and its reason. The "Where to check" pointer is shown **once per sentence**, after its flags, because every flag in a sentence has the same pointer (agreed with Mary, 2026-12-27).
- **R50.** Every sentence is shown, flagged or not. A "flagged only" view waits for Features 8 and 9.
- **R51.** Screen readers announce how many flags a sentence has and read each reason.

### Two levels (agreed with Mary, 2026-12-27)

So that the serious flags don't get lost among the rest, every flag has one of two levels.

- **R52.** **Looks wrong**: broken numbers (R43b), and prices that may have lost a decimal point (R42). These are numbers that look as if something has gone wrong in the transcript.
- **R53.** **Worth checking**: every other flag.
- **R54.** The wording never says something *is* wrong, only that it *looks* wrong or is worth checking. Reasons stay as they are (*"This number looks broken…"*, *"This could be £40.50…"*).
- **R55.** A sentence's marker shows its highest level: *Looks wrong* if any of its flags looks wrong, otherwise *Worth checking*. In the list under the sentence, each *Looks wrong* flag is labelled *Looks wrong*. **Change to make next (Mary, 2026-12-27):** when the sentence has only one flag, the label is shown once, on the marker, not again on the flag.
- **R56.** *Looks wrong* stands out clearly, and not by colour alone:
  - its label says *Looks wrong*, and the other says *Worth checking*;
  - its sentence has a thicker border than a *Worth checking* sentence;
  - its highlighted words have a wavy underline, and *Worth checking* words have a straight one.
- **R57.** Screen readers hear the level with the flag count, e.g. *"Looks wrong: 1 flag looks wrong, 2 worth checking"*.

### Summary line

- **R58.** A line at the top of the results gives the number of flags at each level, e.g. ***Looks wrong: 3** · Worth checking: 22*.
- **R59.** After the *Looks wrong* count comes a link to each *Looks wrong* flag, naming its words and sentence number, e.g. *"£,300" (sentence 8)*. Following a link moves to that sentence, for keyboard and screen-reader users too.
- **R60.** With no *Looks wrong* flags, the line says *Looks wrong: 0* and has no links. With no flags at all, it says so: *Nothing to check: no numbers or dates found.*
- **R61.** This is a first, small part of Feature 8 (flag summary). Feature 8 still adds a count per type and links to every flagged line.

### Printing and saving as PDF

- **R62.** When the page is printed or saved as a PDF, the labels, highlights and borders stay clearly visible. They don't depend on background colours, which browsers often leave out when printing:
  - labels print as dark text with a border;
  - highlighted words keep their underline (wavy or straight);
  - flagged sentences keep their borders;
  - background colours are printed where the browser allows it.

### Real errors used as test cases

The same four number errors appear in **both** of Mary's Google Meet exports, checked against what she actually said. Each must be flagged the same way in both. In the export with times, the pointer must also say "from" with the right paragraph time:

| Transcript says | Mary said | Must be flagged with | Pointer time (with-times export) |
|---|---|---|---|
| `£4050` | £40.50 | *"This could be £40.50, with the decimal point missing."* first, then the forty/fourteen and fifty/fifteen pairs | from 00:00:49 |
| `1450` | £14.50 | *"This could be £14.50, with the decimal point missing."* first (money is mentioned in the sentence before), then the fourteen/forty and fifty/fifteen pairs | from 00:00:49 |
| `407` (after "extension") | 4407 | *"A digit may be missing, especially if someone said 'double' or 'triple'. Check the number."* | from 00:01:11 |
| `£,300` | £1,300 | broken-number opening: a digit may be missing | from 00:00:30 |
| `Thomas` / `Tomas` | Tomasz | not caught by this feature: goes to the names feature (roadmap Feature 20) | — |

---

## Technical constraints

### From the constitution

- **C1.** Plain HTML, CSS and JavaScript as ES modules. No framework, bundler or npm packages anywhere.
- **C2.** Detection logic lives in pure modules apart from page code, and imports in both the browser and Node.
- **C3.** Tests use Node's built-in test runner, plus the headless Chrome page check.
- **C4.** Nothing is sent over the network.
- **C5.** Transcript text is put on the page only as plain text. Highlighting builds `<mark>` elements around text nodes, never `innerHTML`.

### Decided in this spec

- **C6. What the reader returns.** `parseTranscript(text)` returns `{ details, lines }`:
  ```
  details   // export details, as pasted: { attendees: [...], other: [...] } (R1, R2)
  Line {
    index       // 0-based position in the shown list (matches Flag.lineIndex)
    spoken      // the sentence, exactly as written
    speaker     // string or null
    timestamp   // string or null (start time as written)
    pastedLine  // 1-based number of the pasted line it came from
  }
  ```
  A `Line` is now a sentence, not a pasted line. Feature 1's `splitLines` stays as the first step.
- **C7. `Flag` changes.** Each flag also has `start` and `end` (where the excerpt is in `spoken`) and `pointer` (R44). `alternative` is set only for the price reading (R42). Every flag here has `type: "number"`, `source: "rules"` and a `level` (`"looks-wrong"` or `"worth-checking"`, R52). Flags from this rule also carry `kind` (number, date, time, day, tuesday-thursday, code or broken) and `pairs` (the sound-alike pairs named, e.g. `fifteen/fifty`), which build the reason and let the tests check it. `specs/tech-stack.md` is updated to match.
- **C8. Lists in one place.** Number words, ordinals, number exceptions, day and month names, never-a-speaker words, sentence abbreviations, price words and code words each sit in one clearly named, editable list.
- **C9. Performance.** For a 5,000-line transcript, reading, splitting, flagging and displaying take under 2 seconds (success measure 1). Working target: under 1 second.
- **C10. Test material.**
  - `samples/`: made-up transcripts, and Mary's two real Google Meet exports of a made-up script. Used for tests, the manual check and the flag count report. **Never used to report the success measures.**
  - `benchmark/`: real transcripts with errors checked against the recording only. This feature adds a README and no transcripts.

## Out of scope for this feature

- Negatives, tense, names (Features 4, 5, 7). Checking names against a list of people (new Feature 20).
- Summary and counts (Feature 8), sensitivity setting (Feature 9).
- Uploading files (Features 17, 18). Voice tags such as `<v Sarah Jones>` are not read.
- Relative dates (*today, tomorrow, next week*): decided not to flag them. Also *oh* used as zero.
- Joining a sentence that a transcriber has split across two turns.

## Known limitations

- **A short phrase written like a name, after a time.** A line holding only a time and a short phrase where every word has a capital letter, such as `00:00:31 Good Morning`, is read as a heading, with *Good Morning* as the speaker. No words are lost: the speaker name is still shown on the line below. None of the samples has a line like this. If one turns up in a real export, adding the first word (here *Good*) to the never-a-speaker first words (R12) fixes it.

## Decisions on the open points (Mary, 2026-12-27)

1. **The 13th and the 30th** always get the sound-alike pair, with or without a month. The 14th to the 19th get the normal date reason (R40).
2. **Relative dates** (*today, tomorrow, next week*) are not flagged.
3. ***Once* and *a couple*** are not flagged (R36).
4. **Sentences** are used for every format (R19).
5. **Feature 6** is marked done when this feature merges. Its wording is checked in reader testing (R46).
6. **The computer-generated note** has its exact wording in R1, and is tested on a made-up copy of the export (validation 1.5d), because the real export was pasted without it.
