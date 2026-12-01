import { cp, mkdir, readdir, rm, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import process from 'node:process';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(rootDir, 'out');
const publicDir = path.join(rootDir, 'public');
const targetDir = path.join(rootDir, 'cpanel-ready');

async function pathExists(filePath) {
  try {
    await stat(filePath);
    return true;
  } catch {
    return false;
  }
}

async function copyDirectoryContents(sourceDir, destinationDir) {
  const entries = await readdir(sourceDir, { withFileTypes: true });

  for (const entry of entries) {
    const sourcePath = path.join(sourceDir, entry.name);
    const destinationPath = path.join(destinationDir, entry.name);

    await cp(sourcePath, destinationPath, { recursive: true });
  }
}

async function main() {
  if (!(await pathExists(outDir))) {
    throw new Error('Folder out/ belum ditemukan. Jalankan npm run build terlebih dahulu.');
  }

  await rm(targetDir, { recursive: true, force: true });
  await mkdir(targetDir, { recursive: true });

  await copyDirectoryContents(outDir, targetDir);

  const htaccessSource = path.join(publicDir, '.htaccess');
  const htaccessTarget = path.join(targetDir, '.htaccess');

  if (await pathExists(htaccessSource)) {
    await cp(htaccessSource, htaccessTarget);
  }

  process.stdout.write(`CPANEL_READY=${targetDir}\n`);
  process.stdout.write('Upload isi folder cpanel-ready/ ke public_html, bukan foldernya.\n');
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});