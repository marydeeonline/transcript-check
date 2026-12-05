# Feature 1: Paste and display — Requirements

Roadmap item: Phase 1, Feature 1.
Roadmap "done when": pasted text appears as numbered lines, blank lines are ignored, and an empty paste shows a friendly message.

## What it must do

### Page

- **R1.** The page has a heading, a labelled multi-line text box for the transcript, and a button labelled "Check".
- **R2.** Clicking "Check" (or pressing Enter/Space when the button is focused) shows the transcript below the button, one line per item, in an ordered list.
- **R3.** Clicking "Check" again replaces the previous results. Results never accumulate.
- **R4.** The text box keeps its contents after "Check", so the user can edit and re-check.
- **R5.** No flags, highlighting or analysis appear in this feature.

### Splitting into lines

- **R6.** Text is split into lines on any line-ending style: `\n` (Unix/macOS), `\r\n` (Windows) and `\r` (old Mac).
- **R7.** Leading and trailing whitespace (spaces, tabs, non-breaking spaces) is trimmed from each line.
- **R8.** A line that is empty after trimming is blank, and blank lines are not shown.
- **R9.** Spacing *inside* a line is kept exactly as pasted. No words, letters or punctuation are changed, added or removed. (Mission principle 1: flag, never correct.)
- **R10.** Shown lines are numbered 1, 2, 3… consecutively, counting only the lines shown. There are no gaps where blank lines were removed.

### Empty input

- **R11.** If the text box is empty, or contains only whitespace and blank lines, "Check" shows a friendly message in the results area instead of a list: *"Paste a transcript above, then press Check."*
- **R12.** The empty message also clears any previous results.
- **R13.** The "Check" button is never disabled.

### Accessibility (tech stack: accessible by default)

- **R14.** The text box has a visible `<label>`.
- **R15.** Everything works with the keyboard alone: Tab reaches the text box and then the button, with a visible focus style.
- **R16.** The results area is announced to screen readers when it changes (`aria-live="polite"`), including the empty message.
- **R17.** Line numbers are real list numbers (`<ol>`), so assistive technology reads them. They are not just visual text.
- **R18.** Long lines wrap. The page doesn't scroll sideways on a narrow window (down to 320px wide).

## Technical constraints

### From the constitution

- **C1.** Plain HTML, CSS and JavaScript. No framework, no bundler, no npm packages (not in the browser, not for the server, not for tests).
- **C2.** JavaScript is written as ES modules.
- **C3.** The line-splitting logic is a pure function in its own module, kept apart from page code: text in, list of lines out, with no access to the page (`document`, `window`). It must import in both the browser and Node.
- **C4.** Unit tests use Node's built-in test runner (`node --test`).
- **C5.** Nothing is sent over the network. The page makes no requests except for loading its own files from the local server. No analytics, web fonts, CDNs or third-party scripts.

### Decided in this spec

- **C6. Local server (changes the tech stack).** Browsers refuse to load ES modules from a page opened directly from disk (`file://`), so "open the file and it works" isn't possible together with C2. The page is served by a small Node script using only the built-in `http` module, started with one command (`npm start` or `node server.js`). It:
  - serves only files inside the project's public folder (no path traversal, e.g. `/../.env` is refused);
  - listens on `127.0.0.1` only, not the whole network;
  - serves `.js` files with a JavaScript MIME type (required for modules);
  - logs no request bodies (there are none yet, but this sets the pattern for Feature 11).
  `specs/tech-stack.md` must be updated to say "run one command" instead of "open the file".
- **C7. Safe rendering.** Transcript text is put on the page only as plain text (`textContent` or text nodes), never through `innerHTML` or similar. A transcript containing `<script>` or `<img onerror=…>` must be shown literally and never run.
- **C8. Output shape for later features.** The splitter returns an array of objects, not plain strings, so Features 2, 3 and 7 can extend it without breaking it:
  ```
  Line {
    index   // 0-based position in the shown list (matches Flag.lineIndex)
    text    // trimmed line text
  }
  ```
  The displayed number is `index + 1`.
- **C9. Performance.** A 5,000-line transcript (about a 2-hour meeting) displays in under 1 second on a normal laptop.
- **C10. Runtime.** Node.js 22 or later (built-in test runner, built-in `WebSocket` for the browser check script). **Node isn't installed on the development machine yet.** Install the LTS version from nodejs.org before building.
- **C11. Browsers.** Current Chrome, Safari, Firefox and Edge.

## Out of scope for this feature

- Recognising timestamps or speakers (Feature 2). Lines like `Sarah Jones 00:14:32` display as ordinary lines.
- Joining multi-line turns (e.g. Teams exports where the speaker line is followed by the text line). That's for Feature 2, which may group `Line` items. Nothing in this feature should assume one pasted line equals one turn forever.
- Any flags, summary or file upload.
