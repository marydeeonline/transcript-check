# Mission — Skreeve

## One line

Skreeve shows the reader of an AI-generated meeting transcript which lines are most likely to be wrong, explains why, and tells them where to check.

## Who it's for

**Primary user: the absent reader.** Someone who wasn't in the meeting and relies on the transcript as the record. They have no memory of what was said, so they can't spot errors themselves.

Example: an L&D manager reviewing recorded training sessions to turn them into course material.

Other professionals and L&D teams benefit too, but the absent reader decides how the product behaves.

## The problem

AI transcribers make errors that still read as perfectly plausible text. Those errors are never questioned, and they end up in the record as fact.

The errors that matter most, in priority order:

1. **Numbers misheard.** Figures, dates, quantities ("fifteen" vs "fifty", "the 13th" vs "the 30th").
2. **Final sounds.** Short word endings are easily swallowed or misheard, and the wrong version still reads naturally:
   - **Negation:** *can* / *can't*. The wrong version reverses the meaning.
   - **Tense (dropped *-ed*):** "we approve" / "we approved". The wrong version changes whether something has happened. This is as dangerous as negation.
   - ***-teen* / *-ty*:** "fifteen" / "fifty". These overlap with numbers (item 1).
   - **Plurals (dropped *-s*):** "the contract" / "the contracts".
3. **Word boundaries.** The transcriber joins or splits words, e.g. "in the leaves" → "interleaved".
4. **Names.** People, products, organisations.
5. **Phrases that don't fit the context.**

Numbers, negation and tense come first because they **don't look wrong**, and they change decisions: how much, whether, and whether it has already happened.

**Accented and non-native speech.** AI transcribers make more of these errors on accented and non-native speech. So the speakers most often misrecorded are often international colleagues, whose words end up in the record wrong more often than anyone else's.

## What the product does

The user pastes a transcript and sees a list of high-stakes lines. For each flagged line it shows:

- **Why it was flagged**, in plain language (e.g. "Contains a negative. *Can't* is often heard as *can*, which reverses the meaning.")
- **Where to check**: the timestamp and the speaker, when the transcript includes them (e.g. "Check the recording at 00:14:32, or ask Sarah.")
- **A possible alternative reading, only for some error types:**
  - **Word-boundary and context errors:** a hedged alternative (e.g. "Possibly *in the leaves*?"), because the reader may not think of it on their own.
  - **Numbers, plain negatives, tense and plurals:** a reason only. The tool can't guess what was actually said, and it won't pretend to. The reason may name the sound-alike pair (e.g. "*fifteen* and *fifty* sound alike", "*approve* and *approved* sound alike") so the reader knows what to listen for, but it never says which one was said.
  - **One exception: prices with no decimal point.** Transcribers often drop the point when a price is said as "forty fifty", so *£40.50* becomes *£4050*. For a price like this, the reason may name the decimal reading as a possibility (e.g. "This could be *£40.50*, with the decimal point missing."). It never says which one is right, and the transcript is never changed.

## Principles

1. **Flag, never correct.** From text alone the tool can't know what was said. It never rewrites the transcript or presents a guess as the answer.
2. **Every flag explains itself.** No flag without a plain-language reason.
3. **Point to the source of truth.** Every flag sends the reader back to the recording or to the speaker, as precisely as the transcript allows.
4. **Works with what it's given.** Uses timestamps and speaker names when present. Still useful when they're missing.
5. **Private by default.** The basic checks run entirely in the browser. No transcript text leaves the user's machine unless they choose to send it.
6. **AI is opt-in.** The AI-assisted check runs only after the user has been clearly told that the text will be sent to an outside service and has agreed.
7. **High-stakes over high-volume.** Flagging everything makes flags meaningless. Favour the lines where an error would change the meaning or a decision.

## Out of scope

- **Editing or correcting the transcript in place.** That drifts towards claiming to know what was said.
- **User accounts and saved history.** That would mean storing sensitive transcripts.
- **Transcribing audio.** The tool takes a transcript that already exists.

## What success looks like

**All targets below are provisional until we have real benchmark transcripts.** The numbers are working targets for now. Review and confirm them once the benchmark exists.

Each measure can be counted or tested. Measures 1–5 are checked by automated tests. Measures 6–8 are measured against the benchmark set described below.

**Automated (must always pass)**

1. **Speed.** For a 5,000-line transcript (about a 2-hour meeting), the rule-based check shows its results in under 2 seconds on a normal laptop.
2. **Coverage.** In the test transcripts, 100% of lines that contain a figure, number word, date, negative or listed decision verb are flagged. 0 flags are raised by timestamps alone.
3. **Explains, never corrects.** 100% of flags have a non-empty, plain-language reason. 0 alternatives appear on number, negation, tense or plural flags, except the hedged decimal reading on a price written with no decimal point.
4. **Where to check.** On lines that have a timestamp and/or speaker, 100% of flags name them in the "where to check" pointer.
5. **Privacy.** With the AI check off, the page makes 0 network requests apart from loading itself. With it on, 0 requests are made before the user agrees.

**Benchmark (measured as features ship)**

The benchmark is a set of at least 20 real transcripts whose errors have been verified against the recording. It includes accented and non-native speakers.

6. **Catch rate.** At least 90% of the known number, negation and tense errors are on a flagged line.
7. **Fair to every speaker.** The catch rate for accented and non-native speakers is reported separately, and it is no lower than for other speakers.
8. **Not too noisy.** In "Numbers, negatives and tense only" mode, no more than 1 line in 4 is flagged in a typical meeting.

**With readers**

9. **Readers catch more.** Given a transcript with 10 known high-stakes errors, readers using the tool find more of them than readers without it. Tested with at least 5 readers in each group before deployment.
