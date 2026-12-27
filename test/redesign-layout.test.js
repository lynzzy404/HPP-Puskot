import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const projectPath = (relativePath) => fileURLToPath(new URL(`../${relativePath}`, import.meta.url));

async function readProjectFile(relativePath) {
  return readFile(projectPath(relativePath), "utf8");
}

test("icon rail memakai ikon, label mikro, tooltip, aria-label, dan logo Puskot", async () => {
  const html = await readProjectFile("kalkulator.html");
  const css = await readProjectFile("css/style.css");
  const navigation = await readProjectFile("js/navigation.js");

  assert.match(
    html,
    /<nav class="desktop-sidebar" aria-label="Navigasi bagian kalkulator">[\s\S]*?<a class="sidebar-brand rail-item" href="\.\/index\.html" aria-label="KOPI\.PUSKOT, beranda">[\s\S]*?<img src="\.\/assets\/img\/logo-puskot-transparan\.png" alt="">/,
  );
  assert.equal((html.match(/class="rail-icon"/g) ?? []).length, 8);
  assert.equal((html.match(/class="rail-label" aria-hidden="true"/g) ?? []).length, 8);
  assert.equal((html.match(/class="rail-tooltip" aria-hidden="true"/g) ?? []).length, 9);
  assert.equal((html.match(/<button class="rail-item"[^>]*aria-label="[^"]+"/g) ?? []).length, 7);
  assert.match(
    html,
    /<a class="desktop-nav-home rail-item" href="\.\/index\.html" aria-label="Beranda">[\s\S]*?<span class="rail-label" aria-hidden="true">Beranda<\/span>[\s\S]*?<span class="rail-tooltip" aria-hidden="true">Beranda<\/span>/,
  );
  assert.match(html, /<span class="rail-indicator" aria-hidden="true"><\/span>/);

  assert.match(css, /--rail-width:\s*4\.5rem;/);
  assert.match(css, /\.desktop-sidebar\s*\{[\s\S]*?width:\s*var\(--rail-width\);/);
  assert.match(css, /\.rail-label\s*\{[\s\S]*?font-size:\s*0\.625rem;/);
  assert.match(css, /\.rail-item:hover \.rail-tooltip,\s*\.rail-item:focus-visible \.rail-tooltip\s*\{[\s\S]*?opacity:\s*1;[\s\S]*?visibility:\s*visible;/);
  assert.match(css, /\.desktop-nav-list \.rail-item\[aria-current="page"\]\s*\{[\s\S]*?color:\s*var\(--color-sungai\);[\s\S]*?background:/);
  assert.match(css, /\.rail-indicator\s*\{[\s\S]*?background:\s*var\(--color-sungai\);/);
  assert.match(css, /@media \(max-width: 63\.999rem\)[\s\S]*?\.desktop-sidebar\s*\{[\s\S]*?display:\s*none;/);
  assert.match(css, /@media print[\s\S]*?\.desktop-sidebar,[\s\S]*?display:\s*none\s*!important;/);

  assert.match(navigation, /import \{ animate \} from "motion";/);
  assert.match(navigation, /function positionRailIndicator\(/);
  assert.match(navigation, /function animateRailIcon\(/);
  assert.match(navigation, /function resetRailMotion\(/);
  assert.match(navigation, /reducedMotion\.matches \|\| mobileLayout\.matches/);
  assert.doesNotMatch(navigation, /from "(gsap|lenis|framer-motion|animejs)"/);
});

test("navbar floating pill ada di kedua halaman, memakai logo, tautan Menu #menu, dan aman saat cetak", async () => {
  const landing = await readProjectFile("index.html");
  const calculator = await readProjectFile("kalkulator.html");
  const css = await readProjectFile("css/style.css");
  const motion = await readProjectFile("js/motion.js");

  for (const html of [landing, calculator]) {
    assert.match(html, /<header class="floating-navbar">/);
    assert.doesNotMatch(html, /class="app-header"/);
    assert.match(
      html,
      /<a class="navbar-brand" href="\.\/index\.html" aria-label="KOPI\.PUSKOT, beranda">[\s\S]*?src="\.\/assets\/img\/logo-puskot-transparan\.png"[\s\S]*?<span class="navbar-wordmark" aria-hidden="true">KOPI\.PUSKOT<\/span>/,
    );
    assert.match(html, /<nav class="navbar-links" aria-label="Navigasi utama">/);
  }

  assert.match(
    landing,
    /<nav class="navbar-links" aria-label="Navigasi utama">[\s\S]*?<a href="\.\/index\.html" aria-current="page">Beranda<\/a>[\s\S]*?<a href="#menu">Menu<\/a>[\s\S]*?<\/nav>[\s\S]*?<a class="navbar-cta" href="\.\/kalkulator\.html">Hitung HPP<\/a>/,
  );
  assert.match(landing, /<section class="menu-board" id="menu" aria-labelledby="menu-board-title">/);
  assert.doesNotMatch(landing, /id="menu-board"/);
  assert.match(landing, /<h1 id="landing-title">/);
  assert.match(landing, /<a class="landing-secondary" href="#menu">Lihat daftar menu<\/a>/);

  assert.match(
    calculator,
    /<nav class="navbar-links" aria-label="Navigasi utama">[\s\S]*?<a href="\.\/index\.html">Beranda<\/a>[\s\S]*?<a href="\.\/index\.html#menu">Menu<\/a>[\s\S]*?<\/nav>[\s\S]*?<button class="navbar-cta" type="button" data-nav-target="result" aria-controls="panel-result">Lihat Hasil<\/button>/,
  );
  assert.match(calculator, /<h1 id="page-title">Kalkulator HPP<\/h1>/);
  assert.match(motion, /trigger:\s*"#menu"/);

  assert.match(css, /scroll-padding-top:\s*var\(--navbar-clearance\);/);
  assert.match(css, /\.floating-navbar\s*\{[\s\S]*?position:\s*sticky;[\s\S]*?top:\s*var\(--navbar-top\);[\s\S]*?border-radius:\s*999px;[\s\S]*?background:\s*#FFFFFF;/);
  assert.match(css, /\.app-shell\s*\{[\s\S]*?padding:\s*var\(--space-4\) var\(--space-3\) var\(--space-8\);/);
  assert.match(css, /\.navbar-logo\s*\{[\s\S]*?object-fit:\s*contain;/);
  assert.match(css, /@media \(max-width: 36rem\)[\s\S]*?\.navbar-wordmark\s*\{[\s\S]*?display:\s*none;/);
  assert.doesNotMatch(css, /backdrop-filter|linear-gradient|radial-gradient/);
  assert.match(css, /@media print[\s\S]*?\.floating-navbar,[\s\S]*?\.desktop-sidebar,[\s\S]*?display:\s*none\s*!important;/);

  assert.match(css, /\.landing-visual\s*\{[\s\S]*?max-width:\s*30rem;[\s\S]*?aspect-ratio:\s*1 \/ 1;[\s\S]*?justify-self:\s*end;/);
  assert.match(css, /@media \(max-width: 42rem\)[\s\S]*?\.landing-visual\s*\{[\s\S]*?max-width:\s*28rem;[\s\S]*?justify-self:\s*center;/);
  assert.match(css, /\.demo-toast\s*\{[\s\S]*?top:\s*calc\(var\(--navbar-top\) \+ var\(--navbar-height\) \+ var\(--space-3\)\);/);
});

test("font Geist dibundel lokal lewat paket geist dan angka memakai tabular numbers rata kanan", async () => {
  const packageJson = JSON.parse(await readProjectFile("package.json"));
  const fontPackage = JSON.parse(await readProjectFile("node_modules/geist/package.json"));
  const css = await readProjectFile("css/style.css");
  const demoTest = await readProjectFile("test/demo-data.test.js");

  assert.equal(packageJson.dependencies.geist, "1.10.0");
  assert.equal(packageJson.dependencies.geist.includes("^"), false);
  assert.equal(fontPackage.exports["./css/*"], "./dist/css/*");
  assert.match(css, /@import "geist\/css\/sans\.css";/);
  assert.match(css, /--font-heading:\s*"Geist",\s*"Segoe UI",\s*system-ui,\s*-apple-system,\s*BlinkMacSystemFont,\s*Arial,\s*sans-serif;/);
  assert.match(css, /--font-body:\s*"Geist",\s*"Segoe UI",\s*system-ui,\s*-apple-system,\s*BlinkMacSystemFont,\s*Arial,\s*sans-serif;/);
  assert.doesNotMatch(css, /Bricolage Grotesque|Public Sans|fonts\.googleapis|fonts\.gstatic|@import\s+url\(/);
  assert.match(css, /font-variant-numeric:\s*tabular-nums;/);
  assert.match(css, /font-feature-settings:\s*"tnum" 1;/);
  assert.match(css, /\.field input\[data-number-input\]\s*\{[\s\S]*?text-align:\s*right;/);
  assert.match(css, /\.report-table \.numeric-cell\s*\{[\s\S]*?text-align:\s*right;[\s\S]*?font-feature-settings:\s*"tnum" 1;/);
  assert.match(css, /\.print-report-content th\.numeric-cell,\s*\.print-report-content td\.numeric-cell\s*\{[\s\S]*?text-align:\s*right;/);
  assert.match(demoTest, /\.demo-toast/);

  const fontCssPath = projectPath("node_modules/geist/dist/css/sans.css");
  const fontFilePath = projectPath("node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2");
  await access(fontCssPath);
  await access(fontFilePath);
  const fontCss = await readFile(fontCssPath, "utf8");
  const fontFile = await stat(fontFilePath);
  assert.match(fontCss, /font-family:\s*"Geist";[\s\S]*?Geist-Variable\.woff2/);
  assert.ok(fontFile.size > 10_000);
});

test("kolom angka statis dan dinamis memakai teks dengan data-number-input dan inputmode", async () => {
  const html = await readProjectFile("kalkulator.html");
  const ui = await readProjectFile("js/ui.js");
  const css = await readProjectFile("css/style.css");

  assert.doesNotMatch(html, /type="number"/);
  assert.match(
    html,
    /id="product-price"[\s\S]*?type="text"[\s\S]*?inputmode="decimal"[\s\S]*?data-number-input="decimal"[\s\S]*?value="20\.000"[\s\S]*?aria-describedby="product-price-error"[\s\S]*?<p class="field-error" id="product-price-error" role="alert" hidden><\/p>/,
  );
  assert.match(
    html,
    /id="production-quantity"[\s\S]*?type="text"[\s\S]*?inputmode="numeric"[\s\S]*?data-number-input="numeric"[\s\S]*?aria-describedby="production-error"/,
  );
  assert.match(
    html,
    /id="target-margin"[\s\S]*?type="text"[\s\S]*?inputmode="decimal"[\s\S]*?data-number-input="decimal"[\s\S]*?value="40"[\s\S]*?aria-describedby="simulation-error"/,
  );
  assert.match(
    ui,
    /input\.type = "text";\s*input\.dataset\.numberInput = "decimal";\s*input\.inputMode = "decimal";/,
  );
  assert.doesNotMatch(ui, /\.type = "number"|input\.min =|input\.step = "any"/);
  assert.match(css, /\.field input\[data-number-input\]\s*\{[\s\S]*?text-align:\s*right;/);
  assert.doesNotMatch(css, /input\[type="number"\]/);
});
