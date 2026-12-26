// Page wiring: read the textarea, split it into lines, show them.
// Transcript text is only ever inserted with textContent, never as HTML.
import { splitLines } from './lines.js';

const EMPTY_MESSAGE = 'Paste a transcript above, then press Check.';

const transcript = document.getElementById('transcript');
const checkButton = document.getElementById('check');
const results = document.getElementById('results');

function showLines(lines) {
  if (lines.length === 0) {
    const message = document.createElement('p');
    message.textContent = EMPTY_MESSAGE;
    results.replaceChildren(message);
    return;
  }

  const list = document.createElement('ol');
  for (const line of lines) {
    const item = document.createElement('li');
    item.textContent = line.text;
    list.append(item);
  }
  results.replaceChildren(list);
}

checkButton.addEventListener('click', () => {
  showLines(splitLines(transcript.value));
});
