import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFileCandidates = [
  '.env.production.local',
  '.env.local',
  '.env.production',
  '.env',
];

async function fileExists(filePath) {
  try {
    await stat(filePath);
    return true;
  } catch {
    return false;
  }
}

function parseEnvLine(line) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) {
    return null;
  }

  const separator = trimmed.indexOf('=');
  if (separator < 0) {
    return null;
  }

  const key = trimmed.slice(0, separator).trim();
  const rawValue = trimmed.slice(separator + 1).trim();
  const value = rawValue.replace(/^['\"]|['\"]$/g, '');
  return { key, value };
}

async function readEnvFromFiles() {
  for (const envFile of envFileCandidates) {
    const envPath = path.join(rootDir, envFile);
    if (!(await fileExists(envPath))) {
      continue;
    }

    const content = await readFile(envPath, 'utf8');
    const lines = content.split(/\r?\n/);

    for (const line of lines) {
      const entry = parseEnvLine(line);
      if (!entry) {
        continue;
      }

      if (entry.key === 'NEXT_PUBLIC_API_URL' && entry.value) {
        return { value: entry.value, source: envFile };
      }
    }
  }

  return { value: '', source: '' };
}

function normalizeBaseUrl(rawValue) {
  const value = rawValue.trim().replace(/\/+$/, '');
  const parsed = new URL(value);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('NEXT_PUBLIC_API_URL harus menggunakan skema http/https.');
  }

  return parsed.toString().replace(/\/+$/, '');
}

async function pingApiHealth(baseUrl) {
  const healthUrl = `${baseUrl}/api/health`;
  const init = {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'User-Agent': 'cpanel-preflight-check/1.0',
    },
  };

  let response;
  try {
    response = await fetch(healthUrl, init);
  } catch (error) {
    throw new Error(`Tidak bisa menghubungi ${healthUrl}: ${error.message}`);
  }

  if (!response.ok) {
    throw new Error(`Health check gagal (${response.status}) di ${healthUrl}`);
  }

  console.log(`[deploy:cpanel] API health check OK -> ${healthUrl}`);
}

async function main() {
  const skipCheck = (process.env.CPANEL_SKIP_API_HEALTH_CHECK || '').trim() === '1';
  if (skipCheck) {
    console.log('[deploy:cpanel] CPANEL_SKIP_API_HEALTH_CHECK=1 terdeteksi, health check dilewati.');
    return;
  }

  const envValue = (process.env.NEXT_PUBLIC_API_URL || '').trim();
  const fromProcess = envValue ? { value: envValue, source: 'process.env' } : null;
  const fromFiles = await readEnvFromFiles();
  const resolved = fromProcess ?? fromFiles;

  if (!resolved.value) {
    throw new Error('NEXT_PUBLIC_API_URL belum tersedia untuk preflight API health check.');
  }

  const baseUrl = normalizeBaseUrl(resolved.value);
  console.log(`[deploy:cpanel] Preflight API dari ${resolved.source || 'unknown'} -> ${baseUrl}`);
  await pingApiHealth(baseUrl);
}

main().catch((error) => {
  console.error(`[deploy:cpanel] ${error.message}`);
  process.exit(1);
});
