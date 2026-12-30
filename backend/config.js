const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const ENV_FILE = path.join(ROOT, '.env');

// Las variables que ya existen en el sistema tienen prioridad sobre el archivo .env.
function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;

  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (!match || process.env[match[1]] !== undefined) continue;
    process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
}

function loadConfig() {
  loadEnvFile(ENV_FILE);
  return {
    port: Number(process.env.PORT) || 8082,
    eventManagerUrl: process.env.EVENT_MANAGER_URL || 'http://127.0.0.1:3000',
    temporaryFile: path.join(ROOT, 'data', 'temporal.json'),
  };
}

module.exports = { loadConfig };
