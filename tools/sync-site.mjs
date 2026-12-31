// Transfer only the static website. Never copy deployment settings or Git metadata.
import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [mode, path] = process.argv.slice(2);
if (!path || !['check', 'to-site', 'from-site'].includes(mode)) {
  console.error('Usage: node tools/sync-site.mjs check|to-site|from-site SITE_CHECKOUT');
  process.exit(2);
}
const repo = realpathSync(fileURLToPath(new URL('../', import.meta.url)));
const site = realpathSync(path);
const files = ['index.html', 'app.js', 'bihar.svg'];
const [src, dest] = mode === 'from-site' ? [site, repo] : [repo, site];
const directory = root => root === repo ? 'docs' : 'dist';
const filePath = (root, file) => join(root, directory(root), file);
for (const root of [src, dest]) {
  if (!lstatSync(join(root, directory(root))).isDirectory()) throw Error('Expected a website directory');
  for (const file of files) {
    if (!lstatSync(filePath(root, file)).isFile()) throw Error('Expected a regular file: ' + file);
  }
}
const changes = files.filter(file =>
  !readFileSync(filePath(src, file)).equals(readFileSync(filePath(dest, file))));
if (!changes.length) {
  console.log('All three website files match.');
} else if (mode === 'check') {
  console.log('Different files:', changes.join(', '));
  process.exitCode = 1;
} else {
  const git = (...args) => execFileSync('git', ['-C', dest, ...args], { encoding: 'utf8' });
  const paths = files.map(file => directory(dest) + '/' + file);
  git('ls-files', '--error-unmatch', '--', ...paths);
  if (git('status', '--porcelain', '--', ...paths)) {
    throw Error('Destination has local changes. Review them before syncing.');
  }
  for (const file of changes) {
    writeFileSync(filePath(dest, file), readFileSync(filePath(src, file)));
    console.log('Copied', file, 'to', dest);
  }
}
