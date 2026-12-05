# Roadmap — Transcript Check

Small, separate features, built one at a time in this order. Each one should work and be testable on its own before the next starts. Write a short spec for each feature before building it.

---

## Phase 1: Core checks (rules only, fully in the browser)

### 1. Paste and display
A page with a text box and a "Check" button. On click, the transcript is shown back line by line. No flags yet.
**Done when:** pasted text appears as numbered lines, blank lines are ignored, and an empty paste shows a friendly message.

### 2. Read timestamps and speakers
Recognise common timestamp formats (`00:14:32`, `14:32`, `[00:14:32]`) and speaker labels (`Sarah:`, `Sarah Jones 00:14:32`) on each line, and show them separately from the spoken text.
**Done when:** lines with and without timestamps or speakers both display correctly, with tests for each format.

### 3. Flag numbers
Flag lines containing figures, number words, dates, percentages and amounts, each with a plain-language reason. Reason only, no alternative.
**Done when:** a sample transcript's number lines are flagged and timestamps themselves are not.

### 4. Flag negatives
Flag lines containing negation (*not, no, never, can't, won't, didn't, isn't*…), with a reason explaining how mishearing could reverse the meaning. Reason only.
**Done when:** *can't* / *cannot* / *can not* are all caught, and tests cover common contractions.

### 5. "Where to check" on every flag
Each flag ends with a pointer, e.g. "Check the recording at 00:14:32, or ask Sarah." It falls back gracefully when the timestamp or speaker is missing.
**Done when:** all four combinations (both / timestamp only / speaker only / neither) produce sensible wording.

### 6. Flag likely names
Flag capitalised words that look like names of people, products or organisations (not at the start of a sentence), with a reason.
**Done when:** common false positives (*I*, days, months, sentence starts) are not flagged.

### 7. Flag summary
A short summary above the transcript: total flags, a count per type, and links that jump to each flagged line.
**Done when:** counts match the flags shown and every link jumps to the right line.

---

## Phase 2: Working with flags

### 8. Sensitivity setting
Let the user choose "Numbers and negatives only" or "Everything".
**Done when:** switching the setting updates the visible flags without re-pasting.

### 9. Mark a flag as checked
Each flag can be marked "Confirmed correct" or "Was wrong". This lasts for the current page session only, with nothing saved.
**Done when:** the summary shows how many flags are still unchecked.

### 10. Copy checklist
A button that copies the flagged lines (timestamp, speaker, excerpt, reason) as plain text, ready to send to a speaker.
**Done when:** the pasted checklist reads clearly in an email and includes no unflagged lines.

---

## Phase 3: AI-assisted checks (opt-in)

### 11. Local AI server
A small Node.js server with one endpoint that takes transcript text and returns flags in the shared format. The API key comes from an environment variable. No user interface changes yet.
**Done when:** the endpoint works when called from a test script, and fails clearly if the key is missing.

### 12. Opt-in consent
An "Also run AI check" option, off by default, with a plain note that the text will be sent to an outside AI service. No request is sent until the user turns it on.
**Done when:** a check without opt-in makes no network request.

### 13. AI: word-boundary errors
Use the AI to flag likely word-boundary errors (e.g. "interleaved" → possibly "in the leaves"), with a hedged alternative reading.
**Done when:** the sample cases are flagged, alternatives are worded as possibilities, and AI flags are labelled as AI-suggested.

### 14. AI: phrases that don't fit the context
Use the AI to flag phrases that don't fit the surrounding conversation, with a reason and a hedged alternative where one is reasonable.
**Done when:** the AI never offers alternatives for numbers or plain negatives, and never presents a correction as fact.

---

## Phase 4: More input formats

### 15. Upload `.vtt` and `.srt` files
Read subtitle files directly, using their built-in timestamps.
**Done when:** an uploaded file gives the same result as pasting its text.

### 16. Upload `.docx` files
Read Word transcripts (as exported by Teams and others) in the browser.
**Done when:** a sample Teams `.docx` export displays with speakers and timestamps.

---

## Phase 5: Sharing it

### 17. Deploy
Host the page and the AI server so other people can use it without installing anything. Re-check that no transcript text is logged or stored.
**Done when:** it works from a public URL and the privacy note is accurate for the hosted version.

---

## Not on the roadmap (out of scope)

- Editing or correcting the transcript in place
- User accounts or saved history
- Transcribing audio
