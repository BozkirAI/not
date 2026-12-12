import { readFileSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { gzipSync } from 'node:zlib';

const DIST_DIR = resolve(process.cwd(), 'dist');
const INDEX_HTML = join(DIST_DIR, 'index.html');
const INITIAL_JS_BUDGET_BYTES = 60 * 1024; // 60 kB gzip
const INITIAL_CSS_BUDGET_BYTES = 20 * 1024; // 20 kB gzip

if (!existsSync(INDEX_HTML)) {
  console.error('Hata: dist/index.html bulunamadı. Önce "npm run build" çalıştırın.');
  process.exit(1);
}

const html = readFileSync(INDEX_HTML, 'utf8');

// Extract scripts and modulepreloads loaded on initial paint (excluding lazy chunks like pdfjs)
const scriptSrcs = new Set();
for (const match of html.matchAll(/<script[^>]+src="([^"]+)"/g)) {
  if (match[1]) scriptSrcs.add(match[1]);
}
for (const match of html.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+)"/g)) {
  if (match[1]) scriptSrcs.add(match[1]);
}

const cssHrefs = new Set();
for (const match of html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)) {
  if (match[1]) cssHrefs.add(match[1]);
}

let totalJsGzip = 0;
let totalJsRaw = 0;
let pdfjsInInitial = false;

console.log('=== BozkırEdu Not Performans Bütçesi Kontrolü ===\n');
console.log('Başlangıç JS dosyaları:');

for (const src of scriptSrcs) {
  const cleanPath = src.replace(/^\//, '');
  const fullPath = join(DIST_DIR, cleanPath);
  if (!existsSync(fullPath)) continue;
  const buf = readFileSync(fullPath);
  const gz = gzipSync(buf, { level: 9 }).length;
  totalJsRaw += buf.length;
  totalJsGzip += gz;
  if (/pdfjs/i.test(cleanPath)) {
    pdfjsInInitial = true;
  }
  console.log(`  - ${cleanPath}: ${(buf.length / 1024).toFixed(2)} kB ham | ${(gz / 1024).toFixed(2)} kB gzip`);
}

let totalCssGzip = 0;
let totalCssRaw = 0;
console.log('\nBaşlangıç CSS dosyaları:');
for (const href of cssHrefs) {
  const cleanPath = href.replace(/^\//, '');
  const fullPath = join(DIST_DIR, cleanPath);
  if (!existsSync(fullPath)) continue;
  const buf = readFileSync(fullPath);
  const gz = gzipSync(buf, { level: 9 }).length;
  totalCssRaw += buf.length;
  totalCssGzip += gz;
  console.log(`  - ${cleanPath}: ${(buf.length / 1024).toFixed(2)} kB ham | ${(gz / 1024).toFixed(2)} kB gzip`);
}

console.log(`\nToplam Başlangıç JS : ${(totalJsRaw / 1024).toFixed(2)} kB ham | ${(totalJsGzip / 1024).toFixed(2)} kB gzip (Bütçe: ${(INITIAL_JS_BUDGET_BYTES / 1024).toFixed(0)} kB)`);
console.log(`Toplam Başlangıç CSS: ${(totalCssRaw / 1024).toFixed(2)} kB ham | ${(totalCssGzip / 1024).toFixed(2)} kB gzip (Bütçe: ${(INITIAL_CSS_BUDGET_BYTES / 1024).toFixed(0)} kB)`);

let failed = false;

if (pdfjsInInitial) {
  console.error('\nBAŞARISIZ: pdfjs-dist başlangıç yüklemesine sızmış! Yalnızca PDF seçildiğinde dinamik import() ile yüklenmeli.');
  failed = true;
}

if (totalJsGzip >= INITIAL_JS_BUDGET_BYTES) {
  console.error(`\nBAŞARISIZ: Başlangıç JS gzip (${(totalJsGzip / 1024).toFixed(2)} kB) bütçeyi (< 60 kB) aştı.`);
  failed = true;
}

if (totalCssGzip >= INITIAL_CSS_BUDGET_BYTES) {
  console.error(`\nBAŞARISIZ: Başlangıç CSS gzip (${(totalCssGzip / 1024).toFixed(2)} kB) bütçeyi (< 20 kB) aştı.`);
  failed = true;
}

if (failed) {
  process.exit(1);
}

console.log('\nBAŞARILI: Tüm başlangıç paket bütçeleri sınırlar içinde ve pdfjs lazy-loaded.');
