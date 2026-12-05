# Mission — Transcript Check

## One line

Transcript Check shows the reader of an AI-generated meeting transcript which lines are most likely to be wrong, explains why, and tells them where to check.

## Who it's for

**Primary user: the absent reader.** Someone who wasn't in the meeting and relies on the transcript as the record. They have no memory of what was said, so they can't spot errors themselves.

Example: an L&D manager reviewing recorded training sessions to turn them into course material.

Other professionals and L&D teams benefit too, but the absent reader decides how the product behaves.

## The problem

AI transcribers make errors that still read as perfectly plausible text. Those errors are never questioned, and they end up in the record as fact.

The errors that matter most, in priority order:

1. **Numbers misheard.** Figures, dates, quantities ("fifteen" vs "fifty", "the 13th" vs "the 30th").
2. **Final sounds and negation.** Especially *can* / *can't*, where the wrong version reverses the meaning and still reads naturally.
3. **Word boundaries.** The transcriber joins or splits words, e.g. "in the leaves" → "interleaved".
4. **Names.** People, products, organisations.
5. **Phrases that don't fit the context.**

Numbers and negation come first because they **don't look wrong**.

## What the product does

The user pastes a transcript and sees a list of high-stakes lines. For each flagged line it shows:

- **Why it was flagged**, in plain language (e.g. "Contains a negative. *Can't* is often heard as *can*, which reverses the meaning.")
- **Where to check**: the timestamp and the speaker, when the transcript includes them (e.g. "Check the recording at 00:14:32, or ask Sarah.")
- **A possible alternative reading, only for some error types:**
  - **Word-boundary and context errors:** a hedged alternative (e.g. "Possibly *in the leaves*?"), because the reader may not think of it on their own.
  - **Numbers and plain negatives:** a reason only. The tool can't guess what number was actually said, and it won't pretend to.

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

- A reader can paste a transcript and, within seconds, see every line that contains a number or a negative, with a reason for each.
- Where timestamps and speakers exist, every flag tells the reader exactly where to look and who to ask.
- A reader who used the tool catches errors they would otherwise have passed on as fact.
- No transcript text is sent anywhere without the user's explicit agreement.
