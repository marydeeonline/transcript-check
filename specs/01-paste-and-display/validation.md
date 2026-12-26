# Feature 1: Paste and display — Validation

How we'll know it works. Sections 1–3 are automated, and Claude can run them itself. Section 4 is a short manual check for Mary.

| Command | Covers |
|---|---|
| `npm test` | §1 line splitting, §2 server |
| `npm run check:page` | §3 real page in headless Chrome |

All must pass before the feature is called done.

## 1. Line splitting — unit tests (`node --test`)

`splitLines(text)` returns `Line[]`, where each item is `{ index, text }`.

| # | Input | Expected | Req |
|---|---|---|---|
| 1.1 | `"Hello\nWorld"` | `[{index:0,text:"Hello"},{index:1,text:"World"}]` | R6, R10 |
| 1.2 | `"A\r\nB\r\nC"` (Windows) | 3 lines, no `\r` left in any text | R6 |
| 1.3 | `"A\rB"` (old Mac) | 2 lines | R6 |
| 1.4 | `"A\n\n\nB"` | 2 lines, indexes 0 and 1 (no gap) | R8, R10 |
| 1.5 | `"A\n   \n\t\nB"` | 2 lines (whitespace-only lines are blank) | R8 |
| 1.6 | `"   Sarah: hi   "` | text is `"Sarah: hi"` | R7 |
| 1.7 | `"we  can't   do it"` | inside spacing kept exactly | R9 |
| 1.8 | `" A "` (non-breaking spaces at ends) | text is `"A"` | R7 |
| 1.9 | `""` | `[]` | R11 |
| 1.10 | `"  \n\n\t \r\n"` | `[]` | R11 |
| 1.11 | `"<script>alert(1)</script>"` | text unchanged, character for character | R9, C7 |
| 1.12 | Unicode: `"Zoë said café — 50%"`, emoji | unchanged | R9 |
| 1.13 | Trailing newline: `"A\nB\n"` | 2 lines | R8 |
| 1.14 | Function is pure: same input twice gives equal output, and the input string is unchanged | — | C3 |
| 1.15 | Module imports in Node with no `document`/`window` | — | C3 |
| 1.16 | 5,000-line fixture splits in < 100 ms | 5,000 lines | C9 |

## 2. Server — automated (`node --test`)

The tests start the server on a free port and make real HTTP requests.

| # | Check | Expected | Req |
|---|---|---|---|
| 2.1 | `GET /` | 200, HTML, contains the Check button | C6 |
| 2.2 | `GET /js/lines.js` | 200, `Content-Type` is a JavaScript MIME type | C6 |
| 2.3 | `GET /../package.json`, `GET /..%2F.env` | 403 or 404, never file contents | C6 |
| 2.4 | `GET /missing.html` | 404 | C6 |
| 2.5 | Server address | bound to `127.0.0.1` | C6 |
| 2.6 | `package.json` | no `dependencies` or `devDependencies` | C1 |

## 3. Real page — automated (`npm run check:page`, headless Chrome)

The script starts the server, opens the page in headless Chrome, and for each scenario: sets the textarea value, clicks "Check", and reads the results region.

| # | Scenario | Expected | Req |
|---|---|---|---|
| 3.1 | Page loads | No console errors. Label, textarea and "Check" button present | R1, R14 |
| 3.2 | Paste a short sample meeting with blank lines between turns, then Check | `<ol>` with one `<li>` per non-blank line, in order, text matches | R2, R8, R10, R17 |
| 3.3 | Check with an empty box | Friendly message shown, no `<ol>` | R11 |
| 3.4 | Check with only spaces and blank lines | Same friendly message | R11 |
| 3.5 | Paste text, Check, clear the box, Check | Old list gone, message shown | R12 |
| 3.6 | Check twice with different text | Only the second result is shown | R3 |
| 3.7 | After Check | Textarea still holds the pasted text | R4 |
| 3.8 | Paste `<img src=x onerror="window.__pwned=1">` and `<script>window.__pwned=1</script>`, then Check | Shown literally as text. `window.__pwned` is undefined. No `<img>` or `<script>` created in results | C7 |
| 3.9 | Results region | Has `aria-live="polite"` | R16 |
| 3.10 | Keyboard: focus button, press Enter | Results appear | R2, R15 |
| 3.11 | 5,000-line fixture | 5,000 `<li>` items, rendered in < 1 s | C9 |
| 3.12 | Network | No requests other than to the local server during any scenario | C5 |
| 3.13 | Viewport 320px wide with a very long line | No horizontal page scroll | R18 |
| 3.14 | Windows line-ending sample | Same result as the Unix version | R6 |
| 3.15 | Results | No flags or highlights anywhere | R5 |
| 3.16 | Paste `Anna Kowalska   0:03` (three spaces) and a line with several runs of spaces, then Check | Displayed text (as rendered, not just stored) keeps every space | R9 |

## 4. Manual check (about 2 minutes, Mary)

Run `npm start` and open the URL it prints.

**Result, 2026-12-26: passed.** Mary ran it in Chrome. Two steps were done slightly differently, noted below.

- [x] Using only the keyboard: Tab to the box, paste (Cmd+V), Tab to "Check", press Enter. The numbered lines appear.
- [x] The focus outline is clearly visible on the box and the button.
- [x] Paste a real transcript you use (e.g. a Teams or Zoom export). The lines look right, with no blank gaps and numbering from 1.
  *Done with a made-up transcript in a meeting-export layout, not a real export. A real Teams or Zoom export still needs testing before Feature 2 is finished (see the roadmap).*
- [x] Press Check on an empty box. The message reads kindly and makes clear what to do.
- [x] Narrow the browser window. Long lines wrap with no sideways scrolling.
  *Done by zooming in instead of narrowing the window. Browser check 3.13 covers a 320px-wide window.*
- [ ] Optional, result not recorded: with VoiceOver on (Cmd+F5), pressing Check announces the results or the message.

## Roadmap "done when"

| Roadmap criterion | Proven by |
|---|---|
| Pasted text appears as numbered lines | 1.1, 3.2, 3.10 |
| Blank lines are ignored | 1.4, 1.5, 3.2 |
| An empty paste shows a friendly message | 1.9, 1.10, 3.3, 3.4, manual |

The manual check also found a bug: repeated spaces inside a line were displayed as one. It was fixed (`white-space: pre-wrap`), and browser check 3.16 now covers it.
