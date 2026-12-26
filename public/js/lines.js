// Pure line splitter: text in, Line[] out. No access to the page.
// Line { index, text }: index is the 0-based position in the shown list.

export function splitLines(text) {
  return text
    .split(/\r\n|\r|\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '')
    .map((line, index) => ({ index, text: line }));
}
