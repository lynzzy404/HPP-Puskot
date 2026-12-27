import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createInitialNavigationState } from "../js/navigation-state.js";

test("navigasi mobile memulai dengan tab Usaha terlihat dan aktif", () => {
  const state = createInitialNavigationState(true);

  assert.equal(state.activePanel, "business");
  assert.equal(state.inputTabsOpen, true);
});

test("kartu menu desktop tidak memakai pembesaran foto dan menyediakan pemanjangan kartu", async () => {
  const css = await readFile(new URL("../css/style.css", import.meta.url), "utf8");

  assert.doesNotMatch(css, /\.menu-card:hover\s+\.menu-card-photo\s+img[\s\S]*?transform:\s*scale\(1\.04\)/);
  assert.match(css, /\.menu-card:hover,\s*\.menu-card:focus-visible[\s\S]*?height:\s*calc\(100%\s*\+\s*3\.5rem\)/);
  assert.match(css, /@media \(prefers-reduced-motion:\s*reduce\)[\s\S]*?\.menu-card[\s\S]*?height:\s*100%\s*!important/);
});

test("empat kartu menu desktop memakai satu baris dengan lebar sama", async () => {
  const css = await readFile(new URL("../css/style.css", import.meta.url), "utf8");
  const desktopBase = css.split("@media (max-width: 63.999rem)")[0];

  assert.match(desktopBase, /\.menu-board-grid\s*\{[\s\S]*?grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\)/);
  assert.doesNotMatch(desktopBase, /\.menu-board-featured\s*\{[\s\S]*?grid-column:\s*span\s*2;/);
});

test("foto produk memakai aset yang dibundel Vite, bukan path source mentah", async () => {
  const productModule = await readFile(new URL("../js/product.js", import.meta.url), "utf8");

  assert.match(productModule, /"kopsu-aren":\s*"assets\/img\/menu\/kopsu-aren\.jpg"/);
  assert.match(productModule, /"americano-ice":\s*"assets\/img\/menu\/americano-ice\.jpg"/);
  assert.match(productModule, /"kopsu-aren":\s*new URL\(["']\.\.\/assets\/img\/menu\/kopsu-aren\.jpg["']/);
  assert.doesNotMatch(productModule, /new URL\(`\.\.\/\$\{path\}`/);
});

test("laporan menyediakan filter, tabel ringkasan, dan rincian cetak", async () => {
  const html = await readFile(new URL("../kalkulator.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../css/style.css", import.meta.url), "utf8");
  const ui = await readFile(new URL("../js/ui.js", import.meta.url), "utf8");

  assert.match(html, /id="history-filter-period"/);
  assert.match(html, /id="history-filter-product"/);
  assert.match(html, /id="history-filter-category"/);
  assert.match(html, /id="history-table-body"/);
  assert.match(html, /id="print-report-content"/);
  assert.match(html, /id="export-history-csv"/);
  assert.match(css, /@page\s*\{\s*size:\s*A4\s+landscape/);
  assert.match(css, /#print-report-content\[hidden\]\s*\{\s*display:\s*block\s*!important/);
  assert.match(ui, /import logoUrl from ["']\.\.\/assets\/img\/logo-puskot-transparan\.png["']/);
  assert.match(ui, /logo\.src = logoUrl/);
});

test("galat muat riwayat membersihkan tabel yang ada dan menonaktifkan ekspor", async () => {
  const ui = await readFile(new URL("../js/ui.js", import.meta.url), "utf8");

  assert.doesNotMatch(ui, /\bhistoryList\b/);
  assert.match(
    ui,
    /historyTableBody\.replaceChildren\(\);\s*historyEmpty\.hidden = false;\s*exportHistoryCsvButton\.disabled = true;/,
  );
});

test("README mendokumentasikan instalasi, dev, build, dan preview dist", async () => {
  const readme = await readFile(new URL("../README.md", import.meta.url), "utf8");

  assert.match(readme, /npm install/);
  assert.match(readme, /npm run dev/);
  assert.match(readme, /npm run build/);
  assert.match(readme, /npm run preview/);
  assert.match(readme, /folder `dist\/`/);
});
