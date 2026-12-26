// Server tests. Case numbers match specs/01-paste-and-display/validation.md §2.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { startServer } from '../server.js';

let server;
let port;

before(async () => {
  server = await startServer(0);
  port = server.address().port;
});

after(() => new Promise((resolve) => server.close(resolve)));

// Raw request, so paths like /../package.json are sent exactly as written.
function get(path) {
  return new Promise((resolve, reject) => {
    http
      .get({ host: '127.0.0.1', port, path }, (res) => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => resolve({ status: res.statusCode, type: res.headers['content-type'], body }));
      })
      .on('error', reject);
  });
}

test('2.1 GET / serves the page with the Check button', { todo: 'needs public/index.html from task 6' }, async () => {
  const res = await get('/');
  assert.equal(res.status, 200);
  assert.match(res.type, /^text\/html/);
  assert.match(res.body, /<button[^>]*>\s*Check\s*<\/button>/);
});

test('2.2 GET /js/lines.js is served as JavaScript', async () => {
  const res = await get('/js/lines.js');
  assert.equal(res.status, 200);
  assert.match(res.type, /^text\/javascript/);
  assert.match(res.body, /export function splitLines/);
});

test('2.3 paths outside public/ are refused', async () => {
  const pkg = await readFile(new URL('../package.json', import.meta.url), 'utf8');
  for (const path of ['/../package.json', '/..%2F.env', '/..%2Fpackage.json', '/js/..%2F..%2Fpackage.json']) {
    const res = await get(path);
    assert.ok([403, 404].includes(res.status), `${path} gave ${res.status}`);
    assert.ok(!res.body.includes('"skreeve"'), `${path} leaked package.json`);
    assert.notEqual(res.body, pkg);
  }
});

test('2.4 GET /missing.html is 404', async () => {
  const res = await get('/missing.html');
  assert.equal(res.status, 404);
});

test('2.5 server is bound to 127.0.0.1', () => {
  assert.equal(server.address().address, '127.0.0.1');
});

test('2.6 package.json has no dependencies or devDependencies', async () => {
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
});
