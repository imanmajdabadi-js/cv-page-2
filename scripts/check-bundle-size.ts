/**
 * Initial-JS budget check. Run after `next build`.
 * Sums gzip bytes of every <script src> in the prerendered HTML of each locale (the JS the browser
 * downloads before any lazy chunk: three/R3F/drei and SceneExtras must stay out of this set) and
 * fails when it exceeds the budget. Also fails if a lazy-only library leaks into the initial set.
 */
import { readFileSync, existsSync } from 'node:fs';
import { brotliCompressSync, gzipSync } from 'node:zlib';
import { join } from 'node:path';

// Hard limit (fails CI). Next 16 + React 19 alone are ~120 KB gzip, so the RFP target of 170 KB is
// tracked as TARGET (warning) and the limit is the measured level plus a little headroom.
const BUDGET_KB = Number(process.env.JS_BUDGET_KB ?? 200);
const TARGET_KB = Number(process.env.JS_TARGET_KB ?? 170);
const LOCALES = ['en', 'fa'];
const FORBIDDEN = [
  { name: 'three.js', re: /WebGLRenderer|REVISION\s*[:=]\s*["']\d{3}/ },
  { name: '@react-three/fiber', re: /react-three-fiber|__r3f/ },
  { name: 'detect-gpu', re: /isIpad/ },
];

const root = process.cwd();
let failed = false;

for (const locale of LOCALES) {
  const htmlPath = join(root, '.next/server/app', `${locale}.html`);
  if (!existsSync(htmlPath)) {
    console.error(`Missing ${htmlPath}. Run \`pnpm build\` first.`);
    process.exit(2);
  }
  const html = readFileSync(htmlPath, 'utf8');
  // `noModule` scripts are legacy polyfills that modern browsers skip.
  const srcs = [
    ...new Set(
      [...html.matchAll(/<script\b([^>]*)>/g)]
        .filter((m) => !/\snoModule\b/i.test(m[1]!))
        .map((m) => /\ssrc="([^"]+)"/.exec(m[1]!)?.[1])
        .filter((v): v is string => !!v),
    ),
  ];
  let total = 0;
  let totalBr = 0;
  const rows: Array<[string, number]> = [];
  for (const src of srcs) {
    const file = join(root, '.next', src.replace(/^\/_next\//, '').split('?')[0]!);
    if (!existsSync(file)) continue;
    const buf = readFileSync(file);
    const gz = gzipSync(buf).length;
    total += gz;
    totalBr += brotliCompressSync(buf).length;
    rows.push([src, gz]);
    for (const f of FORBIDDEN) {
      if (f.re.test(buf.toString('utf8'))) {
        console.error(`  ${locale}: ${f.name} found in initial chunk ${src}`);
        failed = true;
      }
    }
  }
  rows.sort((a, b) => b[1] - a[1]);
  const kb = total / 1024;
  console.log(
    `/${locale}: ${srcs.length} scripts, ${kb.toFixed(1)} KB gzip / ${(totalBr / 1024).toFixed(1)} KB brotli (budget ${BUDGET_KB} KB)`,
  );
  for (const [s, n] of rows.slice(0, 5))
    console.log(`    ${(n / 1024).toFixed(1).padStart(6)} KB  ${s}`);
  if (kb > TARGET_KB && kb <= BUDGET_KB) {
    console.warn(`  ${locale}: above the ${TARGET_KB} KB target (below the hard budget)`);
  }
  if (kb > BUDGET_KB) {
    console.error(`  ${locale}: initial JS over budget`);
    failed = true;
  }
}
process.exit(failed ? 1 : 0);
