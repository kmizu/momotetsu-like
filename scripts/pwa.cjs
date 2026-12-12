// Build a relative, versioned cache for both root and subdirectory installs.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const root = path.resolve(__dirname, '../build');
const hash = createHash('sha256');
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(file);
    const rel = './' + path.relative(root, file).replaceAll('\\', '/');
    if (/^\.\/logo(192|512)\.png$/.test(rel)) return [];
    if (!/\.(js|css|html|json|png|webp|mp3|woff2)$/.test(rel) || rel === './sw.js') return [];
    hash.update(rel).update(fs.readFileSync(file));
    return [rel];
  });
}
const assets = walk(root);
const worker = fs.readFileSync(path.join(__dirname, 'worker.js'), 'utf8');
const version = hash.update(worker).digest('hex').slice(0, 14);
fs.writeFileSync(
  path.join(root, 'sw.js'),
  'const VERSION="' + version + '", ASSETS=' + JSON.stringify(assets) + ';\n' + worker,
);
console.log('Offline install', version, assets.length, 'assets');
