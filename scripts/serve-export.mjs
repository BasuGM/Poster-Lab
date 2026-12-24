import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const OUT_DIR = path.resolve('out');
const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/+$/, '');
const PORT = Number(process.env.POSTERLAB_PORT || '8080');

if (!fs.existsSync(path.join(OUT_DIR, 'index.html'))) {
  console.error('Build the static export first with `npm run build`.');
  process.exit(1);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
  const [rawPath = '/', query = ''] = (req.url || '/').split('?');
  const decodedPath = decodeURIComponent(rawPath);

  if (BASE_PATH && decodedPath !== BASE_PATH && !decodedPath.startsWith(`${BASE_PATH}/`)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  const relativePath = BASE_PATH ? decodedPath.slice(BASE_PATH.length) || '/' : decodedPath;
  const candidate = path.resolve(OUT_DIR, `.${relativePath}`);

  if (!candidate.startsWith(OUT_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  let filePath = candidate;
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    if (!rawPath.endsWith('/')) {
      const location = `${rawPath}/${query ? `?${query}` : ''}`;
      res.writeHead(301, { Location: location });
      res.end();
      return;
    }
    filePath = path.join(filePath, 'index.html');
  } else if (!fs.existsSync(filePath)) {
    if (fs.existsSync(`${filePath}.html`)) {
      filePath = `${filePath}.html`;
    } else if (fs.existsSync(path.join(filePath, 'index.html'))) {
      filePath = path.join(filePath, 'index.html');
    }
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    const notFound = path.join(OUT_DIR, '404.html');
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    if (fs.existsSync(notFound)) {
      fs.createReadStream(notFound).pipe(res);
    } else {
      res.end('Not Found');
    }
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Serving PosterLab at http://127.0.0.1:${PORT}${BASE_PATH}/`);
});
