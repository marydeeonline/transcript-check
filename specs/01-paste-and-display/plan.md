# Feature 1: Paste and display — Plan

Branch: `feature/01-paste-and-display`
Requirements: [requirements.md](requirements.md) · Validation: [validation.md](validation.md)

## Approach

Build the smallest working page, in a structure that later features slot into without rework:

- **Logic apart from display.** A pure `splitLines(text)` function in its own module returns `Line` objects. The page module calls it and renders the result. The rule modules in Features 3–7 will follow the same pattern: pure function in, data out.
- **One command to run.** A tiny Node server (built-in `http` only) serves the `public/` folder on `127.0.0.1`. This replaces "open the file", which can't work with ES modules (see requirements C6).
- **Two layers of checking.** `node --test` covers the logic. A no-dependency script drives headless Chrome to check the real page end to end. Claude can run both.

### Proposed file layout

```
package.json            # "type": "module"; scripts: start, test, check:page. No dependencies.
server.js               # static file server for public/, 127.0.0.1 only
public/
  index.html
  styles.css
  js/
    app.js              # page wiring: read textarea, call splitLines, render
    lines.js            # pure: splitLines(text) -> Line[]
test/
  lines.test.js         # unit tests for splitLines
  server.test.js        # server serves files, sets MIME types, refuses traversal
  fixtures/             # sample transcripts (plain, Windows line endings, HTML-ish, large)
scripts/
  check-page.js         # headless Chrome end-to-end check
```

`lines.js` sits under `public/` so the browser can load it, and the tests import it from there.

## Tasks, in order

0. **Prerequisite (Mary):** install Node.js 22+ LTS from nodejs.org, then confirm `node --version` works in the terminal.
1. ~~**Update the constitution.**~~ Done in the constitution update commit: `specs/tech-stack.md` now describes the local server, Node 22+ and `127.0.0.1`.
2. **Project skeleton.** `package.json` with `"type": "module"`, the three scripts, no dependencies, and an `engines` field for Node 22+.
3. **Tests first for `splitLines`.** Write `test/lines.test.js` covering every case in validation.md §1, and watch them fail.
4. **Implement `public/js/lines.js`** until the tests pass.
5. **Server.** Write `server.js` and `test/server.test.js` (validation.md §2).
6. **Page.** `index.html`, `styles.css` and `app.js`: label, textarea, button, `aria-live` results region, `<ol>` rendering via `textContent`, empty message.
7. **Fixtures.** Sample transcripts: a realistic short meeting with blank lines between turns, Windows line endings, whitespace-only lines, HTML/script-like text, and a generated 5,000-line transcript.
8. **Browser check script.** `scripts/check-page.js` starts the server, launches the installed Chrome headless with remote debugging, and drives the page over the DevTools protocol using Node's built-in `WebSocket`. It runs the scenarios in validation.md §3, prints pass/fail, and exits non-zero on failure.
9. **Run everything.** `npm test` and `npm run check:page` both pass.
10. **Manual check (Mary).** The short checklist in validation.md §4.
11. **Wrap up.** Tick off the roadmap "done when", commit, and open a PR to `main`.

## Risks and notes

- **Chrome path.** The check script looks for Chrome at the standard macOS location and lets you override it with a `CHROME_PATH` environment variable. If Chrome is missing, it fails with a clear message rather than skipping silently.
- **Feature 2 compatibility.** `Line` objects (not strings) leave room to add `timestamp` and `speaker`, or to group lines into turns, without changing the display contract.
- **Constitution changes.** The constitution was updated on this branch (local server, final-sound errors, accented speech, countable success measures, roadmap renumbered to 19 features), and again on 2026-12-26 (one server for page and AI endpoint, success targets provisional, Feature 4 flags *can* too). The PR review covers both.
