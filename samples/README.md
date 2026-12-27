# Samples

Transcripts used to build and check Skreeve: in the automated tests, in Mary's manual checks, and in the flag count report (`npm run count:flags`).

**Samples are never used to report the mission's success measures (6–8).** Those come only from the benchmark (see `benchmark/README.md`).

## What's here

| File | What it is |
|---|---|
| `google-meet-real-export.txt` | **Real** Google Meet export, without times. Mary reading a made-up script, so nothing in it is confidential. Saved exactly as exported, mistakes included. |
| `google-meet-real-export-with-times.txt` | **Real** Google Meet export of the same script, with times. Saved exactly as exported. |
| `google-meet-made-up-note.txt` | Made up. Google Meet layout with times and the "computer generated" note. |
| `teams-heading.txt` | Made up. Teams layout: name and time on their own line, speech underneath. |
| `teams-older-range.txt` | Made up. Older Teams layout: time range, then the name, then speech. |
| `zoom-vtt-paste.txt` | Made up. Zoom subtitle-style text: `WEBVTT`, block numbers, time ranges. |
| `zoom-saved.txt` | Made up. Zoom saved-transcript layout: `[Name] time`, speech underneath. |
| `inline-labels.txt` | Made up. Times and names on the same line as the speech, labels that aren't speakers, and a non-native speaker's phrasing. |

## Teams and Zoom layouts are unconfirmed

The Teams and Zoom samples are based on layouts these tools are known to produce, but **they haven't been checked against a real export yet**. Treat them as unconfirmed until Mary has tested a real Teams export and a real Zoom export. If a real export looks different, it is saved here unchanged, and the made-up sample and the spec are corrected to match it.

The Google Meet layouts are confirmed by Mary's two real exports.

## Rules

- **Never correct a sample.** The mistakes in the real exports are what we're testing. If an export needs to change, save a new file.
- **Made-up samples use invented names and words**, copying only the layout of each tool's export.
- `expected/` holds the hand-written expected result for each sample: its sentences, speaker, time, flags and "where to check" pointer. The tests compare Skreeve's output with these files.

## The real errors in Mary's exports

Both exports have the same four number errors, checked against what Mary actually said:

| Transcript says | Mary said |
|---|---|
| £4050 | £40.50 |
| 1450 | £14.50 |
| 407 (after "extension") | 4407 |
| £,300 | £1,300 |

They also have a name error, *Thomas* (first export) and *Tomas* (second) for *Tomasz*. That's for roadmap Feature 20.
