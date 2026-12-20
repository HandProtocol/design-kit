// The no-sandbox patch for awwwards-jury's browser.mjs (why: see install.sh).
//   node patch-browser.mjs <file>...            apply it
//   node patch-browser.mjs --only-ours <file> <original>   exit 0 if <file> is <original> plus this patch and nothing else
import fs from 'node:fs';

export function patch(src) {
  if (src.includes('chromiumSandbox: false')) return src;
  const out = src.replace("const args = ['--enable-unsafe-swiftshader'", "const args = ['--no-sandbox', '--enable-unsafe-swiftshader'")
    .replace('chromium.launch({ args })', 'chromium.launch({ args, chromiumSandbox: false })')
    .replace('chromium.launch({ executablePath, args })', 'chromium.launch({ executablePath, args, chromiumSandbox: false })')
    .replace('chromium.launch({ channel, args })', 'chromium.launch({ channel, args, chromiumSandbox: false })');
  if (!out.includes("'--no-sandbox'") || (out.match(/chromiumSandbox: false/g) || []).length < 3) return null;
  return out.replace("'--ignore-gpu-blocklist'];", "'--ignore-gpu-blocklist']; // design-kit patch: Chromium sandbox off (see install.sh)");
}

const args = process.argv.slice(2);
if (args[0] === '--only-ours') {
  process.exit(fs.readFileSync(args[1], 'utf8') === patch(fs.readFileSync(args[2], 'utf8')) ? 0 : 1);
}
let bad = 0;
for (const f of args) {
  const src = fs.readFileSync(f, 'utf8');
  const out = patch(src);
  if (out === null) {
    bad = 1;
    console.error(`FAILED  ${f}: its code changed, patch not applied. Add --no-sandbox and chromiumSandbox: false to its chromium.launch calls by hand.`);
  } else if (out === src) console.log(`ok      ${f} (already patched)`);
  else { fs.writeFileSync(f, out); console.log(`patched ${f}`); }
}
process.exit(bad);
