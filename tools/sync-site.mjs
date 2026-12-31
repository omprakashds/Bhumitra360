// Transfer only the static website. Never copy deployment settings or Git metadata.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, lstatSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [mode, path] = process.argv.slice(2);
if (!path || !['check', 'to-site', 'from-site'].includes(mode)) {
  console.error('Usage: node tools/sync-site.mjs check|to-site|from-site SITE_CHECKOUT');
  process.exit(2);
}
const repo = realpathSync(fileURLToPath(new URL('../', import.meta.url)));
const site = realpathSync(path);
const files = ['index.html', 'app.js', 'bihar.svg','lookup.js','analysis.js','scan.js','references.json','tools.css','devanagari.woff','OFL.txt','type.css','revenue.js','official.js','official.html','jamabandi.css','jamabandi.js','transfer.js','bhumitra-jamabandi.zip','data/revenue.bin', ...Array.from({length:10},(_,i)=>'data/case-'+i+'.bin')];
const [src, dest] = mode === 'from-site' ? [site, repo] : [repo, site];
const directory = root => root === repo ? 'docs' : 'dist';
const filePath = (root, file) => join(root, directory(root), file);
for (const root of [src, dest]) {
  if (!lstatSync(join(root, directory(root))).isDirectory()) throw Error('Expected a website directory');
  const subdir = filePath(root, 'data');
  if (existsSync(subdir) && !lstatSync(subdir).isDirectory()) throw Error('Expected data directory');
  for (const file of files) {
    if (root === dest && !existsSync(filePath(root, file))) continue;
    if (!lstatSync(filePath(root, file)).isFile()) throw Error('Expected a regular file: ' + file);
  }
}
const changes = files.filter(file =>
  !existsSync(filePath(dest, file)) || !readFileSync(filePath(src, file)).equals(readFileSync(filePath(dest, file))));
if (!changes.length) {
  console.log('All website files match.');
} else if (mode === 'check') {
  console.log('Different files:', changes.join(', '));
  process.exitCode = 1;
} else {
  const git = (...args) => execFileSync('git', ['-C', dest, ...args], { encoding: 'utf8' });
  const paths = files.map(file => directory(dest) + '/' + file);
  git('ls-files', '--error-unmatch', '--', ...paths.filter(path=>existsSync(join(dest,path))));
  if (git('status', '--porcelain', '--', ...paths)) {
    throw Error('Destination has local changes. Review them before syncing.');
  }
  mkdirSync(filePath(dest,'data'),{recursive:true});
  for (const file of changes) {
    writeFileSync(filePath(dest, file), readFileSync(filePath(src, file)));
    console.log('Copied', file, 'to', dest);
  }
}
