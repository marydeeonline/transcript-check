# Tech Stack — Skreeve

Aim: the simplest stack that works, suited to building one small feature at a time with Claude Code.

## Overview

| Layer | Choice | Why |
|---|---|---|
| Front end | Plain HTML, CSS and JavaScript | No framework or build step. One command starts it. |
| Local server | Small Node.js server, built-in `http` module only | Serves the page, because browsers won't load ES modules from a file opened from disk. Later it also hosts the AI endpoint. |
| Rule-based detection | JavaScript modules, run in the browser | Free, fast, predictable and testable. Transcript stays on the user's machine. |
| AI-assisted detection (opt-in) | An endpoint on the same server, calling the Claude API | Catches word-boundary, context and dropped-ending errors that rules can't. The server keeps the API key out of the browser. |
| Tests | Node's built-in test runner (`node --test`), plus a script that drives headless Chrome | Nothing extra to install. The logic and the real page are both checked automatically. |
| Runtime | Node.js 22 or later | Built-in test runner and built-in `WebSocket` (used by the page-check script). |
| Hosting | Local laptop at first, deployment later | Keeps early work simple. Deploying is a separate roadmap item. |

## Front end

- A single page: `index.html`, one stylesheet, and JavaScript as ES modules (`<script type="module">`).
- No framework, no bundler, no npm packages in the browser.
- Accessible by default: semantic HTML, keyboard-usable, and flags not shown by colour alone.
- Transcript text is only ever inserted as plain text (`textContent`), never as HTML.

## Local server

**Decision: one server.** A single local Node server serves both the page and the AI endpoint (Feature 12). There is no separate AI service or second process.

- Start it with one command (`npm start`), then open the address it prints. Opening `index.html` straight from disk won't work, because browsers block ES modules on `file://` pages.
- Node's built-in `http` module only. No npm packages, no Express.
- Listens on `127.0.0.1` only, so other machines on the network can't reach it.
- Serves only the files in `public/`, and refuses paths that try to reach outside it (e.g. `/../.env`).
- Never logs request bodies or transcript text.

## Detection: two stages

### Stage 1: rules (always on, in the browser)

- Pure JavaScript functions: transcript text in, list of flags out. They don't touch the page.
- Covers what patterns can catch reliably: numbers and number words (with a specific reason for *-teen* / *-ty* sound-alikes), dates, negatives (*not, can't, won't, didn't, never*…) and the positive *can* (a possible misheard *can't*), tense on a fixed list of decision and status verbs (*approve / approved*…), and likely names.
- Every rule produces a plain-language reason.
- Each rule has its own unit tests with real-looking transcript lines.

### Stage 2: AI-assisted (opt-in)

- One endpoint on the local server that takes transcript text and returns flags.
- Calls the Claude API. Pick the model when that feature is built.
- Covers what rules can't: word-boundary errors, phrases that don't fit the context, tense and plural endings that clash with the context, and hedged alternative readings.
- The API key is kept in an environment variable (`.env`, never committed) and only on the server.
- The browser sends text to the server **only** after the user has agreed to it. With no agreement, no request is made.
- AI output uses the same flag format as the rules, so the page displays both the same way.
- Prompt and response handling must enforce the mission: no "corrections", and alternatives only for word-boundary and context flags, never for numbers, plain negatives, tense or plurals.

## Shared data shape

The transcript reader turns pasted text into export details (such as Google Meet's attendee list) and a list of sentences. Each sentence is one `Line`:

```
Line {
  index       // position in the shown list
  spoken      // the sentence, exactly as written
  speaker     // if known
  timestamp   // if known (start time as written)
  pastedLine  // which pasted line it came from
}
```

Rules and AI both produce flags in one shape, so the display code doesn't care where a flag came from:

```
Flag {
  lineIndex     // which sentence (the Line it belongs to)
  type          // "number" | "negation" | "tense" | "plural" | "name" | "word-boundary" | "context"
  excerpt       // the words that triggered it
  start, end    // where the excerpt sits in the sentence's spoken text (for highlighting)
  reason        // plain-language explanation
  alternative   // optional hedged reading; only for word-boundary and context, and for the
                // decimal reading of a price written with no decimal point ("£4050" -> "£40.50")
  pointer       // "where to check" wording: start time ("from"), speaker, and the sentence's first words
  timestamp     // if the sentence has one
  speaker       // if the sentence has one
  source        // "rules" | "ai"
  level         // "looks-wrong" | "worth-checking": how much it stands out
  kind, pairs   // optional detail a rule may add (e.g. the number rule's "code" kind and its sound-alike pairs)
}
```

## Privacy and data handling

- No database and no server-side storage of transcripts.
- Stage 1 sends nothing over the network. The page loads its own files from the local server, and that's all.
- Stage 2 sends text only to our own server, which passes it to the Claude API, and only after the user opts in.
- The server never logs or stores transcript text.
- No analytics or third-party scripts that could see transcript text.

## Conventions

- Keep detection logic in separate, testable modules, apart from page and display code.
- Write a spec for each roadmap feature before building it.
- Each feature ships with tests for its logic.
- Each detection feature adds its sample cases to the shared benchmark (see the roadmap). The benchmark includes accented and non-native speakers.
