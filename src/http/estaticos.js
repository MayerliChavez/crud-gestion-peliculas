const fs = require('node:fs/promises');
const path = require('node:path');
const { AppError } = require('../errores');

const PUBLIC_DIR = path.join(__dirname, '..', '..', 'public');

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
};

// Solo entrega archivos que estén dentro de public/ y tengan un tipo conocido.
function resolvePublicFile(pathname) {
  let relative;
  try {
    relative = decodeURIComponent(pathname === '/' ? '/index.html' : pathname);
  } catch {
    return null;
  }
  const file = path.join(PUBLIC_DIR, relative);
  const allowed = file.startsWith(PUBLIC_DIR + path.sep)
    && !relative.includes('\0')
    && CONTENT_TYPES[path.extname(file)];
  return allowed ? file : null;
}

async function serveStatic(request, response, pathname) {
  const file = ['GET', 'HEAD'].includes(request.method) ? resolvePublicFile(pathname) : null;
  if (!file) throw new AppError(404, 'No encontrado');

  let content;
  try {
    content = await fs.readFile(file);
  } catch (error) {
    if (['ENOENT', 'EISDIR', 'ENOTDIR'].includes(error.code)) throw new AppError(404, 'No encontrado');
    throw error;
  }
  response.writeHead(200, {
    'Content-Type': CONTENT_TYPES[path.extname(file)],
    'Cache-Control': 'no-cache',
  });
  response.end(request.method === 'HEAD' ? undefined : content);
}

module.exports = { serveStatic };
