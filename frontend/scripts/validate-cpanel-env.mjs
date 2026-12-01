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
  const value = rawValue.replace(/^['"]|['"]$/g, '');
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

function isAbsoluteHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

async function main() {
  const envValue = (process.env.NEXT_PUBLIC_API_URL || '').trim();
  const fromProcess = envValue ? { value: envValue, source: 'process.env' } : null;
  const fromFiles = await readEnvFromFiles();
  const resolved = fromProcess ?? fromFiles;

  if (!resolved.value) {
    console.error('[deploy:cpanel] NEXT_PUBLIC_API_URL belum diset.');
    console.error('[deploy:cpanel] Set di process.env atau .env.production dengan URL backend absolut.');
    console.error('[deploy:cpanel] Contoh: NEXT_PUBLIC_API_URL=https://api.example.com');
    process.exit(1);
  }

  if (!isAbsoluteHttpUrl(resolved.value)) {
    console.error(`[deploy:cpanel] NEXT_PUBLIC_API_URL tidak valid: ${resolved.value}`);
    console.error('[deploy:cpanel] Nilai harus URL absolut dengan skema http/https.');
    process.exit(1);
  }

  console.log(`[deploy:cpanel] NEXT_PUBLIC_API_URL aktif dari ${resolved.source || 'unknown'} -> ${resolved.value}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
