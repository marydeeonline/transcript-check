# Tech Stack — Transcript Check

Aim: the simplest stack that works, suited to building one small feature at a time with Claude Code.

## Overview

| Layer | Choice | Why |
|---|---|---|
| Front end | Plain HTML, CSS and JavaScript | No framework or build step. Open the file and it works. |
| Rule-based detection | JavaScript modules, run in the browser | Free, fast, predictable and testable. Transcript stays on the user's machine. |
| AI-assisted detection (opt-in) | Small Node.js server calling the Claude API | Catches word-boundary and context errors that rules can't. The server keeps the API key out of the browser. |
| Tests | Node's built-in test runner (`node --test`) | Nothing extra to install. |
| Hosting | Local laptop at first, deployment later | Keeps early work simple. Deploying is a separate roadmap item. |

## Front end

- A single page: `index.html`, one stylesheet, and JavaScript as ES modules (`<script type="module">`).
- No framework, no bundler, no npm packages in the browser.
- Accessible by default: semantic HTML, keyboard-usable, and flags not shown by colour alone.

## Detection: two stages

### Stage 1: rules (always on, in the browser)

- Pure JavaScript functions: transcript text in, list of flags out. They don't touch the page.
- Covers what patterns can catch reliably: numbers and number words, dates, negatives (*not, can't, won't, didn't, never*…), and likely names.
- Every rule produces a plain-language reason.
- Each rule has its own unit tests with real-looking transcript lines.

### Stage 2: AI-assisted (opt-in)

- A small Node.js server (built-in `http` module, or Express if needed) with one endpoint that takes transcript text and returns flags.
- Calls the Claude API. Pick the model when that feature is built.
- Covers what rules can't: word-boundary errors, phrases that don't fit the context, and hedged alternative readings.
- The API key is kept in an environment variable (`.env`, never committed) and only on the server.
- The browser sends text to the server **only** after the user has agreed to it. With no agreement, no request is made.
- AI output uses the same flag format as the rules, so the page displays both the same way.
- Prompt and response handling must enforce the mission: no "corrections", and alternatives only for word-boundary and context flags, never numbers or plain negatives.

## Shared data shape

Rules and AI both produce flags in one shape, so the display code doesn't care where a flag came from:

```
Flag {
  lineIndex     // which transcript line
  type          // "number" | "negation" | "name" | "word-boundary" | "context"
  excerpt       // the words that triggered it
  reason        // plain-language explanation
  alternative   // optional hedged reading; only for word-boundary and context
  timestamp     // if the line has one
  speaker       // if the line has one
  source        // "rules" | "ai"
}
```

## Privacy and data handling

- No database and no server-side storage of transcripts.
- Stage 1 sends nothing over the network.
- Stage 2 sends text only to our own server, which passes it to the Claude API, and only after the user opts in.
- No analytics or third-party scripts that could see transcript text.

## Conventions

- Keep detection logic in separate, testable modules, apart from page and display code.
- Write a spec for each roadmap feature before building it.
- Each feature ships with tests for its logic.
