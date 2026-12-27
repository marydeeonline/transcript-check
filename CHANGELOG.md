# Changelog — Skreeve

What changed in Skreeve, newest first. One entry for each merge into `main`, written in plain English.

## 2026-12-27 — Replanning: Features 2 and 3 built together, and this changelog

A change to the plan, not to the tool itself. Skreeve works the same as before.

**What's new**
- The roadmap now builds Features 2 and 3 together as the next feature: reading timestamps and speakers, and flagging numbers. They depend on each other. The number check needs to know which parts of a line are timestamps so that it doesn't flag them, and the first flags give the timestamp and speaker display something real to show. Both keep their numbers, so references to other features stay the same.
- The reminder to test with a real Teams or Zoom export is kept as part of this combined feature.
- This changelog was started, with an entry for Feature 1.
- A project instruction for Claude now writes a plain-English changelog entry before each merge, and shows it to Mary for approval first.

## 2026-12-26 — Feature 1: Paste and display

The first working version of Skreeve. You can paste a transcript into the page, press Check, and see it shown back as numbered lines. It doesn't flag anything yet. This is the base that the checks will be built on.

**What's new**
- A simple page with a box for the transcript and a Check button.
- Pressing Check shows the transcript line by line, numbered from 1. Blank lines are left out, and the numbering has no gaps.
- Each line is shown exactly as pasted. Spaces at the start and end are trimmed, but no words, letters, punctuation or spacing inside the line are changed.
- If the box is empty, a friendly message says what to do: "Paste a transcript above, then press Check."
- It works with the keyboard alone, screen readers announce the results, and long lines wrap on narrow screens.
- It runs on your own computer, started with one command. Nothing is sent over the internet.

**How it was checked**
- Automated tests cover how lines are split, including transcripts from Windows and Mac, blank lines, extra spaces and unusual characters.
- An automated check opens the page in a real browser (Chrome, running in the background) and goes through 16 scenarios, including a 5,000-line transcript (about a two-hour meeting), which appears in well under a second.
- The tests also confirm that text which looks like web code is shown as plain text and never runs, and that the page makes no outside connections.
- Mary checked it by hand in Chrome and it passed. That check found one bug: repeated spaces inside a line were shown as a single space. It was fixed, and an automated check now covers it.

**Still to do**
- Test with a real Teams or Zoom export. The manual check used a made-up transcript laid out like a meeting export. This is now part of the next feature (Features 2 and 3).
- The optional screen reader check (VoiceOver) was not recorded.
