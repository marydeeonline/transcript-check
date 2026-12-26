// End-to-end check of the real page in headless Chrome (validation.md §3).
// No dependencies: drives Chrome over the DevTools protocol using Node's built-in WebSocket.
// Starts its own server on a free port, so it doesn't clash with `npm start`.
// Set CHROME_PATH to use a Chrome installed somewhere other than the standard macOS location.
import { spawn } from 'node:child_process';
import { access, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { startServer } from '../server.js';

const CHROME_PATH = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const EMPTY_MESSAGE = 'Paste a transcript above, then press Check.';

const fixture = (name) => readFile(new URL(`../test/fixtures/${name}`, import.meta.url), 'utf8');
// Independent of lines.js: what the page should show for a given paste.
const expectedLines = (text) => text.split(/\r\n|\r|\n/).map((line) => line.trim()).filter((line) => line !== '');

function check(condition, reason) {
  if (!condition) throw new Error(reason);
}

function sameList(actual, expected, what = 'lines') {
  check(actual.length === expected.length, `expected ${expected.length} ${what}, got ${actual.length}`);
  const i = actual.findIndex((item, n) => item !== expected[n]);
  check(i === -1, `item ${i + 1} differs: expected ${JSON.stringify(expected[i])}, got ${JSON.stringify(actual[i])}`);
}

// --- Chrome and the DevTools protocol -------------------------------------

async function launchChrome(userDataDir) {
  try {
    await access(CHROME_PATH);
  } catch {
    throw new Error(`Chrome not found at "${CHROME_PATH}". Install Google Chrome, or set CHROME_PATH to where it is.`);
  }
  const chrome = spawn(
    CHROME_PATH,
    [
      '--headless',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--window-size=1280,800',
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );
  const browserWsUrl = await new Promise((resolve, reject) => {
    let output = '';
    let found = false;
    const timer = setTimeout(() => reject(new Error('Chrome did not start within 15 seconds.')), 15000);
    chrome.stderr.on('data', (chunk) => {
      if (found) return;
      output += chunk;
      const match = output.match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) {
        found = true;
        clearTimeout(timer);
        resolve(match[1]);
      }
    });
    chrome.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome closed before it was ready (exit code ${code}).`));
    });
  });
  return { chrome, debugOrigin: `http://${new URL(browserWsUrl).host}` };
}

async function findPageTarget(debugOrigin) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const targets = await (await fetch(`${debugOrigin}/json/list`)).json();
    const page = targets.find((target) => target.type === 'page');
    if (page) return page.webSocketDebuggerUrl;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('Chrome opened no page to test.');
}

class Cdp {
  static connect(url) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(url);
      ws.addEventListener('open', () => resolve(new Cdp(ws)), { once: true });
      ws.addEventListener('error', () => reject(new Error(`Could not connect to Chrome at ${url}`)), { once: true });
    });
  }

  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    ws.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const call = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) call.reject(new Error(`${call.method}: ${message.error.message}`));
        else call.resolve(message.result);
      } else {
        for (const listener of this.listeners.get(message.method) ?? []) listener(message.params);
      }
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject, method }));
  }

  on(method, listener) {
    if (!this.listeners.has(method)) this.listeners.set(method, new Set());
    this.listeners.get(method).add(listener);
  }

  once(method) {
    return new Promise((resolve) => {
      const listener = (params) => {
        this.listeners.get(method).delete(listener);
        resolve(params);
      };
      this.on(method, listener);
    });
  }

  close() {
    this.ws.close();
  }
}

// --- Page helpers ----------------------------------------------------------

function pageHelpers(cdp, url) {
  async function evaluate(expression) {
    const { result, exceptionDetails } = await cdp.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (exceptionDetails) {
      throw new Error(`page script error: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`);
    }
    return result.value;
  }

  const nextFrame = () =>
    evaluate('new Promise((r) => requestAnimationFrame(() => setTimeout(() => r(true), 0)))');

  return {
    evaluate,
    nextFrame,

    async fresh() {
      const loaded = cdp.once('Page.loadEventFired');
      await cdp.send('Page.navigate', { url });
      await loaded;
    },

    setText: (text) => evaluate(`document.getElementById('transcript').value = ${JSON.stringify(text)}; true`),

    async clickCheck() {
      const { x, y } = await evaluate(`(() => {
        const button = document.getElementById('check');
        button.scrollIntoView({ block: 'center' });
        const r = button.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      })()`);
      for (const type of ['mousePressed', 'mouseReleased']) {
        await cdp.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
      }
      await nextFrame();
    },

    async pressKey(key) {
      const keys = {
        Tab: { code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 },
        Enter: { code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: '\r' },
      };
      const { text, ...codes } = keys[key];
      await cdp.send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', key, text, ...codes });
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key, ...codes });
      await nextFrame();
    },

    readResults: () =>
      evaluate(`(() => {
        const results = document.getElementById('results');
        const list = results.querySelector('ol');
        const message = results.querySelector('p');
        return {
          lists: results.querySelectorAll('ol').length,
          items: list ? [...list.children].map((li) => li.textContent) : [],
          message: message ? message.textContent : null,
        };
      })()`),

    focusState: () =>
      evaluate(`(() => {
        const el = document.activeElement;
        const style = getComputedStyle(el);
        return { id: el.id, outline: style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0 };
      })()`),
  };
}

// --- Scenarios ---------------------------------------------------------------

function scenarios({ cdp, page, origin, consoleErrors, requests }) {
  const { evaluate, fresh, setText, clickCheck, pressKey, readResults, focusState, nextFrame } = page;

  async function pasteAndCheck(text) {
    await fresh();
    await setText(text);
    await clickCheck();
    return readResults();
  }

  return [
    {
      id: '3.1',
      name: 'Page loads with heading, label, text box and Check button, and no console errors',
      async run() {
        consoleErrors.length = 0;
        await fresh();
        await nextFrame();
        const found = await evaluate(`(() => ({
          heading: document.querySelector('h1')?.textContent.trim(),
          label: document.querySelector('label[for="transcript"]')?.textContent.trim(),
          textarea: document.getElementById('transcript')?.tagName,
          button: document.getElementById('check')?.textContent.trim(),
        }))()`);
        check(found.heading, 'no heading');
        check(found.label, 'no visible label for the text box');
        check(found.textarea === 'TEXTAREA', 'no text box');
        check(found.button === 'Check', 'no button labelled "Check"');
        check(consoleErrors.length === 0, `console errors: ${consoleErrors.join(' | ')}`);
      },
    },
    {
      id: '3.2',
      name: 'Short meeting with blank lines: one numbered item per non-blank line, in order',
      async run() {
        const text = await fixture('short-meeting.txt');
        const result = await pasteAndCheck(text);
        check(result.lists === 1, `expected one numbered list, found ${result.lists}`);
        sameList(result.items, expectedLines(text));
      },
    },
    {
      id: '3.3',
      name: 'Empty box shows the friendly message, no list',
      async run() {
        const result = await pasteAndCheck('');
        check(result.message === EMPTY_MESSAGE, `message was ${JSON.stringify(result.message)}`);
        check(result.lists === 0, 'a list was shown');
      },
    },
    {
      id: '3.4',
      name: 'Only spaces and blank lines shows the same message',
      async run() {
        const result = await pasteAndCheck('   \n\n\t  \r\n \u00A0 \n');
        check(result.message === EMPTY_MESSAGE, `message was ${JSON.stringify(result.message)}`);
        check(result.lists === 0, 'a list was shown');
      },
    },
    {
      id: '3.5',
      name: 'Check, clear the box, Check again: old list gone, message shown',
      async run() {
        await pasteAndCheck('Sarah: hello\nTomasz: hi');
        await setText('');
        await clickCheck();
        const result = await readResults();
        check(result.lists === 0, 'the old list is still there');
        check(result.message === EMPTY_MESSAGE, `message was ${JSON.stringify(result.message)}`);
      },
    },
    {
      id: '3.6',
      name: 'Check twice with different text: only the second result is shown',
      async run() {
        await pasteAndCheck('First line\nSecond line');
        await setText('Third line');
        await clickCheck();
        const result = await readResults();
        check(result.lists === 1, `expected one list, found ${result.lists}`);
        sameList(result.items, ['Third line']);
      },
    },
    {
      id: '3.7',
      name: 'After Check, the text box still holds the pasted text',
      async run() {
        const text = '  Sarah: keep me  \n\nTomasz: and me\n';
        await pasteAndCheck(text);
        const kept = await evaluate(`document.getElementById('transcript').value`);
        check(kept === text, `text box now holds ${JSON.stringify(kept)}`);
      },
    },
    {
      id: '3.8',
      name: 'Script and image tags are shown as plain text and never run',
      async run() {
        const text = await fixture('html-like.txt');
        await pasteAndCheck(text);
        await evaluate('new Promise((r) => setTimeout(() => r(true), 500))'); // give any onerror time to fire
        const found = await evaluate(`({
          pwned: typeof window.__pwned,
          dangerous: document.querySelectorAll('#results img, #results script, #results a, #results b').length,
        })`);
        check(found.pwned === 'undefined', 'injected code ran (window.__pwned was set)');
        check(found.dangerous === 0, `${found.dangerous} HTML element(s) were created from the transcript`);
        sameList((await readResults()).items, expectedLines(text));
      },
    },
    {
      id: '3.9',
      name: 'Results area is announced to screen readers (aria-live="polite")',
      async run() {
        await fresh();
        const live = await evaluate(`document.getElementById('results').getAttribute('aria-live')`);
        check(live === 'polite', `aria-live is ${JSON.stringify(live)}`);
      },
    },
    {
      id: '3.10',
      name: 'Keyboard only: Tab to box, Tab to button (focus visible), Enter shows results',
      async run() {
        await fresh();
        await setText('Sarah: hello\nTomasz: hi');
        await evaluate('document.activeElement.blur(); true');
        await pressKey('Tab');
        let focus = await focusState();
        check(focus.id === 'transcript', `first Tab went to ${JSON.stringify(focus.id)}, not the text box`);
        check(focus.outline, 'no visible focus outline on the text box');
        await pressKey('Tab');
        focus = await focusState();
        check(focus.id === 'check', `second Tab went to ${JSON.stringify(focus.id)}, not the Check button`);
        check(focus.outline, 'no visible focus outline on the Check button');
        await pressKey('Enter');
        sameList((await readResults()).items, ['Sarah: hello', 'Tomasz: hi']);
      },
    },
    {
      id: '3.11',
      name: '5,000-line transcript: 5,000 numbered items, shown in under 1 second',
      async run() {
        await fresh();
        await setText(await fixture('large-5000.txt'));
        const timing = await evaluate(`new Promise((resolve) => {
          const start = performance.now();
          document.getElementById('check').click();
          requestAnimationFrame(() => {
            document.body.offsetHeight; // finish layout
            setTimeout(() => resolve({
              ms: performance.now() - start,
              count: document.querySelectorAll('#results li').length,
            }), 0);
          });
        })`);
        check(timing.count === 5000, `expected 5,000 items, got ${timing.count}`);
        check(timing.ms < 1000, `took ${Math.round(timing.ms)} ms`);
        return `${Math.round(timing.ms)} ms`;
      },
    },
    {
      id: '3.13',
      name: 'At 320px wide with a very long line, the page does not scroll sideways',
      async run() {
        await cdp.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 1, mobile: false });
        try {
          await pasteAndCheck(`Sarah: ${'x'.repeat(3000)}\nhttps://example.com/${'a-very-long-path-'.repeat(100)}`);
          const size = await evaluate(`({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth })`);
          check(size.scroll <= size.client, `page is ${size.scroll}px wide in a ${size.client}px window`);
        } finally {
          await cdp.send('Emulation.clearDeviceMetricsOverride');
        }
      },
    },
    {
      id: '3.14',
      name: 'Windows line endings give the same result as the Unix version',
      async run() {
        const unix = (await pasteAndCheck(await fixture('short-meeting.txt'))).items;
        const windows = (await pasteAndCheck(await fixture('short-meeting-windows.txt'))).items;
        check(unix.length > 0, 'the Unix version showed nothing');
        sameList(windows, unix);
      },
    },
    {
      id: '3.15',
      name: 'No flags or highlights anywhere (tested on the deliberate-errors sample)',
      async run() {
        const text = await fixture('deliberate-errors.txt');
        const result = await pasteAndCheck(text);
        sameList(result.items, expectedLines(text));
        const extras = await evaluate(`[...document.querySelectorAll('#results *')]
          .filter((el) => !['OL', 'LI'].includes(el.tagName) || el.hasAttribute('class') || el.hasAttribute('style') || (el.tagName === 'LI' && el.children.length > 0))
          .map((el) => el.outerHTML.slice(0, 80))`);
        check(extras.length === 0, `extra markup in results: ${extras.join(' | ')}`);
      },
    },
    {
      id: '3.16',
      name: 'Repeated spaces inside a line are displayed exactly as pasted',
      async run() {
        const pasted = ['Anna Kowalska   0:03', 'Tomasz:  we  agreed   fifteen    thousand'];
        await pasteAndCheck(pasted.join('\n'));
        // innerText is the text as displayed, after the browser's whitespace handling.
        const shown = await evaluate(`[...document.querySelectorAll('#results li')].map((li) => li.innerText)`);
        sameList(shown, pasted, 'displayed lines');
      },
    },
    {
      id: '3.12',
      name: 'No network requests other than to the local server, across all scenarios',
      async run() {
        check(requests.length > 0, 'no requests were seen at all, so this check could not work');
        const outside = requests.filter((url) => !url.startsWith(`${origin}/`) && !url.startsWith('data:'));
        check(outside.length === 0, `requests to: ${[...new Set(outside)].join(', ')}`);
        return `${requests.length} requests, all local`;
      },
    },
  ];
}

// --- Main ----------------------------------------------------------------------

async function main() {
  const server = await startServer(0);
  const origin = `http://127.0.0.1:${server.address().port}`;
  const userDataDir = await mkdtemp(path.join(tmpdir(), 'skreeve-chrome-'));
  let chrome;
  let cdp;
  let failed = 0;

  try {
    const launched = await launchChrome(userDataDir);
    chrome = launched.chrome;
    const version = (await (await fetch(`${launched.debugOrigin}/json/version`)).json()).Browser;
    cdp = await Cdp.connect(await findPageTarget(launched.debugOrigin));

    const consoleErrors = [];
    const requests = [];
    cdp.on('Runtime.consoleAPICalled', (e) => {
      if (e.type === 'error' || e.type === 'assert') consoleErrors.push(e.args.map((a) => a.value ?? a.description).join(' '));
    });
    cdp.on('Runtime.exceptionThrown', (e) => consoleErrors.push(e.exceptionDetails.exception?.description ?? e.exceptionDetails.text));
    cdp.on('Log.entryAdded', (e) => {
      if (e.entry.level === 'error') consoleErrors.push(`${e.entry.text}${e.entry.url ? ` (${e.entry.url})` : ''}`);
    });
    cdp.on('Network.requestWillBeSent', (e) => requests.push(e.request.url));
    for (const domain of ['Page', 'Runtime', 'Log', 'Network']) await cdp.send(`${domain}.enable`);
    await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });

    console.log(`Browser check: ${version}, page ${origin}/\n`);
    const page = pageHelpers(cdp, `${origin}/`);
    for (const scenario of scenarios({ cdp, page, origin, consoleErrors, requests })) {
      try {
        const note = await scenario.run();
        console.log(`PASS  ${scenario.id.padEnd(5)} ${scenario.name}${note ? ` (${note})` : ''}`);
      } catch (err) {
        failed++;
        console.log(`FAIL  ${scenario.id.padEnd(5)} ${scenario.name}\n        why: ${err.message}`);
      }
    }
    console.log(`\n${failed === 0 ? 'All scenarios passed.' : `${failed} scenario(s) failed.`}`);
  } finally {
    cdp?.close();
    if (chrome && chrome.exitCode === null) {
      await new Promise((resolve) => {
        chrome.once('exit', resolve);
        chrome.kill();
      });
    }
    server.closeAllConnections();
    server.close();
    await rm(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
  process.exitCode = failed === 0 ? 0 : 1;
}

main().catch((err) => {
  console.error(`Browser check could not run: ${err.message}`);
  process.exitCode = 1;
});
