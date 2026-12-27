# Roadmap — Skreeve

Small, separate features, built one at a time in this order. Each one should work and be testable on its own before the next starts. Write a short spec for each feature before building it. (Exception: Features 2 and 3 are built together as one feature. See below.)

**Benchmark, built up as we go.** Each detection feature (3–7, 14–16) adds its sample cases to a shared benchmark of real transcripts with errors verified against the recording, including accented and non-native speakers. The mission's success measures 6–8 are reported from it.

---

## Phase 1: Core checks (rules only, fully in the browser)

### 1. Paste and display
A page with a text box and a "Check" button. On click, the transcript is shown back line by line. No flags yet.
**Done when:** pasted text appears as numbered lines, blank lines are ignored, and an empty paste shows a friendly message.
**Status: done** (2026-12-26). All automated checks and Mary's manual check passed.

### 2 + 3. Read timestamps and speakers, and flag numbers (built together)
**Next up.** Features 2 and 3 are built together as one feature, with one spec, one branch and one merge. They depend on each other: the number check has to know which parts of a line are timestamps so that it doesn't flag them, and the first flags give the timestamp and speaker display something real to show. They keep their own numbers so that references to other features stay the same.

**Part A: Read timestamps and speakers (Feature 2).**
Recognise common timestamp formats (`00:14:32`, `14:32`, `[00:14:32]`) and speaker labels (`Sarah:`, `Sarah Jones 00:14:32`) on each line, and show them separately from the spoken text.

**Part B: Flag numbers (Feature 3).**
Flag lines containing figures, number words, dates, percentages and amounts, each with a plain-language reason. Reason only, no alternative.
Numbers in the *-teen* / *-ty* range (13–19 and 30–90, as words or figures, including inside larger amounts such as "15,000" or "£40") get a specific reason that names the sound-alike, e.g. "*Fifteen* and *fifty* sound alike. Check which was said."

**Done when:**
- lines with and without timestamps or speakers both display correctly, with tests for each format;
- a sample transcript's number lines are flagged, and timestamps themselves are not;
- every *-teen* / *-ty* number gets the sound-alike reason.

**Before it's finished:** test with a real Teams or Zoom export. Feature 1's manual check used only a made-up transcript in a meeting-export layout.

### 4. Flag negatives
Flag lines containing negation (*not, no, never, can't, won't, didn't, isn't*…), with a reason explaining how mishearing could reverse the meaning. Reason only.
Also flag the positive *can*, because a misheard *can't* is transcribed as *can* and reads naturally. The reason says that *can* and *can't* sound alike.
**Open question for the Feature 4 spec:** how to keep the noise down. *Can* is very common, so flagging every one could break the mission's "high-stakes over high-volume" principle and the noise target.
**Done when:** *can't* / *cannot* / *can not* are all caught, plain *can* is caught too, and tests cover common contractions.

### 5. Flag tense on decision verbs
Flag lines containing a verb from a short list of decision and status verbs (e.g. *approve, agree, sign, decide, confirm, cancel, complete, launch, deliver, finish, receive, pay*) in either its base or *-ed* form. The reason explains that a dropped or added *-ed* changes whether something has happened, e.g. "*Approve* and *approved* sound alike, especially before *the* or *to*. Check whether this has already happened." Reason only. Rules handle this because a fixed list of high-stakes verbs is predictable and testable. Tense errors on other verbs are left to the AI (Feature 16).
**Done when:** both forms of every listed verb are flagged (*approve / approves / approved*), verbs not on the list are not, and the list sits in one place where it can be edited.

### 6. "Where to check" on every flag
Each flag ends with a pointer, e.g. "Check the recording at 00:14:32, or ask Sarah." It falls back gracefully when the timestamp or speaker is missing.
**Done when:** all four combinations (both / timestamp only / speaker only / neither) produce sensible wording.

### 7. Flag likely names
Flag capitalised words that look like names of people, products or organisations (not at the start of a sentence), with a reason.
**Done when:** common false positives (*I*, days, months, sentence starts) are not flagged.

### 8. Flag summary
A short summary above the transcript: total flags, a count per type, and links that jump to each flagged line.
**Done when:** counts match the flags shown and every link jumps to the right line.

---

## Phase 2: Working with flags

### 9. Sensitivity setting
Let the user choose "Numbers, negatives and tense only" or "Everything".
**Done when:** switching the setting updates the visible flags without re-pasting.

### 10. Mark a flag as checked
Each flag can be marked "Confirmed correct" or "Was wrong". This lasts for the current page session only, with nothing saved.
**Done when:** the summary shows how many flags are still unchecked.

### 11. Copy checklist
A button that copies the flagged lines (timestamp, speaker, excerpt, reason) as plain text, ready to send to a speaker.
**Done when:** the pasted checklist reads clearly in an email and includes no unflagged lines.

---

## Phase 3: AI-assisted checks (opt-in)

### 12. Local AI server
Add one endpoint to the same local server that already serves the page (one server for both, not a separate service). It takes transcript text and returns flags in the shared format. The API key comes from an environment variable. No user interface changes yet.
**Done when:** the endpoint works when called from a test script, and fails clearly if the key is missing.

### 13. Opt-in consent
An "Also run AI check" option, off by default, with a plain note that the text will be sent to an outside AI service. No request is sent until the user turns it on.
**Done when:** a check without opt-in makes no network request.

### 14. AI: word-boundary errors
Use the AI to flag likely word-boundary errors (e.g. "interleaved" → possibly "in the leaves"), with a hedged alternative reading.
**Done when:** the sample cases are flagged, alternatives are worded as possibilities, and AI flags are labelled as AI-suggested.

### 15. AI: phrases that don't fit the context
Use the AI to flag phrases that don't fit the surrounding conversation, with a reason and a hedged alternative where one is reasonable.
**Done when:** the AI never offers alternatives for numbers, negatives, tense or plurals, and never presents a correction as fact.

### 16. AI: dropped endings (tense and plurals)
Use the AI to flag endings that clash with the context. Tense: "Last week we approve the budget". Plurals: "we signed the contract" when several contracts were discussed. These need the context, because rules can't spot a missing *-ed* or *-s* without flagging every verb and noun. The tense check covers any verb, not only Feature 5's list. Reason only: the reason names both forms, with no alternative.
**Done when:** the sample cases are flagged, AI flags are labelled as AI-suggested, no flag has an alternative, and lines already flagged for tense by the rules are not flagged twice.

---

## Phase 4: More input formats

### 17. Upload `.vtt` and `.srt` files
Read subtitle files directly, using their built-in timestamps.
**Done when:** an uploaded file gives the same result as pasting its text.

### 18. Upload `.docx` files
Read Word transcripts (as exported by Teams and others) in the browser.
**Done when:** a sample Teams `.docx` export displays with speakers and timestamps.

---

## Phase 5: Sharing it

### 19. Deploy
Host the page and the server so other people can use it without installing anything. Re-check that no transcript text is logged or stored.
**Done when:** it works from a public URL and the privacy note is accurate for the hosted version.

---

## Not on the roadmap (out of scope)

- Editing or correcting the transcript in place
- User accounts or saved history
- Transcribing audio
