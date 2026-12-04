// Turns a single-bundle web export into ONE self-contained HTML file:
// - the JS bundle is inlined,
// - every /assets/... file it references (fonts, icons) becomes a data: URI,
// - the URL path is reset to "/" before the router starts, so routing works
//   whatever URL the hosting frame gives the page.
//
// Usage:
//   LEON_SINGLE_BUNDLE=1 EXPO_OFFLINE=1 npx expo export --platform web --output-dir dist-single
//   node scripts/build-artifact.mjs dist-single dist-artifact/index.html
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';

const [src = 'dist-single', out = 'dist-artifact/index.html'] = process.argv.slice(2);
const MIME = { '.ttf': 'font/ttf', '.otf': 'font/otf', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.wav': 'audio/wav' };

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const html = readFileSync(join(src, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"[^>]*><\/script>/g)].map((m) => m[1]);
if (scripts.length !== 1) throw new Error(`expected one bundle, found ${scripts.length}: build with LEON_SINGLE_BUNDLE=1`);
let js = readFileSync(join(src, scripts[0]), 'utf8');

let inlined = 0;
for (const file of walk(join(src, 'assets'))) {
  const url = '/' + relative(src, file).split('\\').join('/');
  if (!js.includes(`"${url}"`)) continue;
  const mime = MIME[extname(file).toLowerCase()];
  if (!mime) throw new Error(`no MIME type for ${file}`);
  js = js.split(`"${url}"`).join(`"data:${mime};base64,${readFileSync(file).toString('base64')}"`);
  inlined++;
}
const leftover = js.match(/"\/assets\/[^"]+"/);
if (leftover) throw new Error(`asset not inlined: ${leftover[0]}`);

// Never let bundle text close the inline <script> early.
js = js.split('</script').join('<\\/script');

const boot = `<script>try{if(location.pathname!=='/')history.replaceState(null,'','/')}catch(e){}</script>`;
const page = html
  .replace(/<link rel="icon"[^>]*\/>/, '')
  .replace(/<script src="[^"]+"[^>]*><\/script>/, () => `${boot}<script>${js}</script>`);

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, page);
console.log(`wrote ${out}: ${(page.length / 1048576).toFixed(2)} MiB, ${inlined} assets inlined`);
