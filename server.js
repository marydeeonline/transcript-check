// Static file server for public/. Node's built-in http module only.
// Listens on 127.0.0.1 so other machines can't reach it. Logs no requests.
import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const HOST = '127.0.0.1';
const PORT = 3000;
const PUBLIC_DIR = fileURLToPath(new URL('./public/', import.meta.url));

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
};

// Map a request URL to a file inside public/, or null if it would reach outside.
function resolvePath(url) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(url, `http://${HOST}`).pathname);
  } catch {
    return null;
  }
  if (pathname.endsWith('/')) pathname += 'index.html';
  const filePath = path.resolve(PUBLIC_DIR, `.${pathname}`);
  return filePath.startsWith(PUBLIC_DIR) ? filePath : null;
}

function sendText(res, status, message) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(message);
}

export function createServer() {
  return http.createServer(async (req, res) => {
    const filePath = resolvePath(req.url);
    if (filePath === null) return sendText(res, 403, 'Forbidden');
    try {
      const body = await readFile(filePath);
      const type = TYPES[path.extname(filePath)] ?? 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': type });
      res.end(body);
    } catch {
      sendText(res, 404, 'Not found');
    }
  });
}

// Start listening on 127.0.0.1. Port 0 picks a free port (used by the tests).
export function startServer(port = PORT) {
  const server = createServer();
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, HOST, () => resolve(server));
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  startServer().then(
    (server) => console.log(`Transcript Check is running at http://${HOST}:${server.address().port}/`),
    (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} is already in use. Close the other program using it, then try again.`);
      } else {
        console.error(`Could not start the server: ${err.message}`);
      }
      process.exit(1);
    },
  );
}
