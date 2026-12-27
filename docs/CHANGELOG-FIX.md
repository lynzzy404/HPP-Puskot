# Changelog Perbaikan

Semua fase dikerjakan berurutan. Setiap diagnosis di bawah dicatat sebelum
perbaikan fase terkait. Rumus HPP dan logika kalkulasi harga tidak diubah.

## Fase A — Penyimpanan dan ekspor

### Akar masalah sebelum perbaikan

`getProductPhotoPath()` mengembalikan URL absolut dari `new URL(...).href`,
lalu URL itu disimpan sebagai `produk.foto`. Validator storage memang hanya
menerima path relatif kanonis `assets/img/menu/...`, sehingga simpan/ekspor
gagal sebelum data ditulis atau berkas dibuat. Uji awal menunjukkan
`file:///D:/.../assets/img/menu/kopsu-aren.jpg` tidak sama dengan path relatif
yang disyaratkan.

Verifikasi browser kemudian membuktikan bahwa template dinamis di `new URL()`
tidak dianalisis Vite: bundle menghasilkan `/js/undefined`, gambar menjadi
`naturalWidth: 0`, dan fallback tampil. Permintaan endpoint tersebut berstatus
200 tetapi berisi bukan gambar; Console tidak menunjukkan galat.

### File yang diubah

- `js/product.js`, `js/ui.js`
- `test/storage.test.js`, `test/ui-layout.test.js`
- `docs/CHANGELOG-FIX.md`

Path kanonis yang disimpan kini terpisah dari URL gambar tampilan yang
dibundel Vite sebagai aset statis. Validator tidak dilonggarkan; path relatif
data lama tetap diterima.

### Uji gagal sebelum perbaikan

```text
node --test --test-name-pattern "empat produk memiliki path foto" test/storage.test.js

✖ empat produk memiliki path foto kalkulator yang sesuai
  actual: 'file:///D:/.../assets/img/menu/kopsu-aren.jpg'
  expected: 'assets/img/menu/kopsu-aren.jpg'
```

Uji sesudah perbaikan: uji path kanonis lulus; empat aset produk di browser
production memiliki `naturalWidth: 1200`, ukuran tampil positif, dan fallback
tersembunyi. Uji gambar hasil Vite juga lulus.

## Fase B — Validasi biaya

### Akar masalah sebelum perbaikan

`calculateReceipt()` mengizinkan daftar BBB, BTKL, atau BOP kosong; akibatnya
biaya Rp0 dapat ditampilkan sebagai hasil yang valid. Pemeriksaan baris juga
tidak konsisten mewajibkan nama dan satuan BBB. Baris setengah terisi tidak
selalu menghasilkan pesan spesifik.

### File yang diubah

- `js/calc.js`, `js/storage.js`, `js/ui.js`
- `test/calc.test.js`, `test/storage.test.js`
- `docs/CHANGELOG-FIX.md`

Masing-masing komponen biaya kini membutuhkan setidaknya satu baris valid.
Baris kosong total diabaikan; baris yang terisi sebagian menghasilkan galat
berbahasa Indonesia dengan identitas komponen/baris. Aturan diterapkan pada
kalkulasi, storage, dan impor/ekspor. Perilaku matematis `calculateProduct()`
dengan TBP nol tetap dipertahankan sesuai SPEC.

### Uji gagal sebelum perbaikan

```text
node --test --test-name-pattern "menolak komponen biaya|menolak baris BBB" test/calc.test.js

✖ struk menolak komponen biaya yang tidak memiliki baris valid
  AssertionError: Expected values to be strictly equal: true !== false
✖ struk menolak baris BBB tanpa satuan dengan identitas baris
  AssertionError: Expected values to be strictly equal: true !== false
ℹ tests 2
ℹ pass 0
ℹ fail 2
```

## Fase C — Semantik BTKL dan BOP

### Akar masalah sebelum perbaikan

BTKL lama hanya menjumlahkan `jumlah × tarif`, termasuk satuan shift/bulan
yang dapat membebankan gaji sebulan ke satu batch. BOP lama hanya mempunyai
nama dan nominal, tanpa kategori, mode alokasi, atau keterangan wajib untuk
biaya langsung.

### Konflik SPEC yang dipertahankan secara terbuka

SPEC saat ini menjelaskan model BTKL lama (`jumlah`, `satuan`, `tarif`) dan
mengizinkan satuan shift/bulan. Permintaan fase ini menggantinya dengan
pekerja × tarif per jam × durasi alokasi. Data lama dengan satuan jam
dimigrasikan tanpa mengubah subtotal; data shift/bulan ditolak dengan pesan
konversi yang jelas karena informasi untuk konversi tidak tersedia. BOP lama
dimigrasikan menjadi nominal langsung dengan catatan. SPEC tidak diubah.

### File yang diubah

- `js/calc.js`, `js/storage.js`, `js/ui.js`
- `kalkulator.html`, `css/style.css`
- `test/calc.test.js`, `test/storage.test.js`, `test/ui-layout.test.js`
- `docs/CHANGELOG-FIX.md`

BTKL kini memakai posisi, jumlah pekerja, tarif per jam, durasi alokasi, dan
catatan konversi opsional. BOP mendukung kategori, alokasi berdasar tarif
periode, dan nominal langsung dengan keterangan wajib. Istilah UI menjadi
"Biaya Overhead Pabrik (BOP)".

### Uji gagal sebelum perbaikan

```text
node --test --test-name-pattern "BTKL mengalokasikan|BOP alokasi|BOP langsung tanpa" test/calc.test.js

✖ BTKL mengalokasikan pekerja berdasarkan tarif per jam dan durasi sesi
  actual: 0; expected: 60000
✖ BOP alokasi menghitung tarif periode dikali dasar sesi
  actual: 0; expected: 30000
✖ BOP langsung tanpa keterangan ditolak secara spesifik
  actual message: "BTKL baris 1: jumlah dan biaya harus berupa angka nol atau lebih."
ℹ tests 3
ℹ pass 0
ℹ fail 3
```

Sesudah perbaikan dan di browser: BTKL `2 × Rp15.000 × 2 jam = Rp60.000`;
BOP `Rp900.000 / 3.000 × 100 = Rp30.000`; BOP langsung tanpa keterangan
ditolak dengan `BOP baris 1: keterangan wajib diisi.`

## Fase D — Seeder data contoh

### Akar masalah sebelum perbaikan

Belum ada seeder/dataset contoh atau pengaman idempotensi. Saat riwayat
kosong, kalkulator hanya menampilkan baris biaya kosong. Identitas awal belum
lengkap, periode belum Desember 2026, dan label simulasi/estimasi belum ada.

### File yang diubah

- `js/seeder.js`, `js/ui.js`, `kalkulator.html`, `package.json`
- `test/seeder.test.js`, `docs/CHANGELOG-FIX.md`

Empat record Desember 2026 dimuat satu kali hanya ketika riwayat kosong.
Riwayat user tidak ditimpa; tombol muat ulang meminta konfirmasi. Identitas,
periode awal, dan label simulasi/estimasi ditampilkan.

### Uji gagal sebelum perbaikan

```text
node --test test/seeder.test.js

Error [ERR_MODULE_NOT_FOUND]: Cannot find module 'D:\03-SMT\00-Project\HPP-Puskot\js\seeder.js'
ℹ tests 1
ℹ pass 0
ℹ fail 1
```

## Fase E — Laporan, ekspor, cetak, dan tes

### Akar masalah sebelum perbaikan

Riwayat hanya berupa daftar tanpa filter/tabel ringkasan atau hapus per
record. CSV hanya berisi rincian biaya, satu record rusak dapat menghentikan
pemuatan riwayat, dan mode cetak hanya menampilkan struk. README serta folder
test yang diminta tidak tersedia.

Verifikasi production menemukan dua masalah tambahan sebelum perbaikannya:

- Cabang galat riwayat memanggil identifier `historyList` yang sudah tidak
  didefinisikan setelah daftar diganti tabel. JSON storage rusak menyebabkan
  `ReferenceError` dan status error tidak tampil.
- Logo cetak diberi path source relatif secara dinamis. Vite hanya
  mengeluarkan logo halaman yang direferensikan statis; URL logo cetak
  menerima `200 text/html` dari fallback server dan `naturalWidth: 0`.
- Margin CSV ditulis sebagai float mentah (`51.800000000000004`), sedangkan
  tabel menampilkannya dua desimal (`51,80%`).

### File yang diubah

- `js/storage.js`, `js/product.js`, `js/report.js`, `js/ui.js`
- `kalkulator.html`, `css/style.css`, `package.json`, `README.md`
- `test/storage.test.js`, `test/report.test.js`, `test/ui-layout.test.js`
- `docs/CHANGELOG-FIX.md`

Laporan kini memiliki tabel ringkasan dan filter periode/produk/kategori.
Record rusak dilewati dengan jumlah yang dilaporkan; hapus per record memakai
konfirmasi. CSV memuat ringkasan dan rincian, menjaga mitigasi formula
injection, dan margin ditulis dua desimal agar konsisten dengan tabel. Cetak
A4 landscape memuat logo aset bundle, identitas, ringkasan, rincian, dan
disclaimer simulasi. README menjelaskan instalasi, dev, test, build, dan
preview.

### Uji gagal sebelum perbaikan

```text
node --test --test-name-pattern "CSV ekspor mencantumkan|riwayat melewati|laporan menyediakan" test/storage.test.js test/ui-layout.test.js

✖ CSV ekspor mencantumkan ringkasan biaya dan hasil
  expected /RINGKASAN/; CSV aktual hanya memiliki header/detail biaya
✖ riwayat melewati record rusak dan melaporkan jumlahnya
  TypeError: loadCalculationHistoryWithStatus is not a function
✖ laporan menyediakan filter, tabel ringkasan, dan rincian cetak
  expected id="history-filter-period"; filter dan tabel belum tersedia
ℹ tests 3
ℹ pass 0
ℹ fail 3
```

Uji tambahan sebelum perbaikan margin CSV:

```text
node --test --test-name-pattern "CSV ringkasan membulatkan margin" test/storage.test.js

✖ CSV ringkasan membulatkan margin sesuai presisi tabel laporan
  actual: "51.800000000000004"
  expected: "51.80"
ℹ tests 1
ℹ pass 0
ℹ fail 1
```

Reproduksi browser sebelum perbaikan fallback riwayat:

```text
localStorage["puskot.hpp.v1"] = "{"
pageerror: ReferenceError: historyList is not defined
history-status: ""
history-table-body rows: 0
```

### Bukti production sesudah perbaikan

- Browser: save ke riwayat, ekspor CSV/JSON, lalu impor JSON berhasil. Nilai
  sebelum/sesudah impor tetap total `Rp16.000`, HPP `Rp1.600`; path foto
  tersimpan `assets/img/menu/kopsu-aren.jpg`.
- Browser: filter periode 2026-12 menampilkan 4 record; filter produk dan
  kategori masing-masing menampilkan record yang sesuai.
- Browser: CSV memuat ringkasan dan rincian untuk empat produk; total, HPP,
  dan margin cocok dengan tabel. Tidak ada float margin berlebih.
- Browser: record invalid dilewati, 3 record valid tetap tampil dan status
  melaporkan `1 record rusak dilewati`; tidak ada galat Console.
- Browser: hapus per record setelah konfirmasi menurunkan riwayat dari 4 ke
  3 record dan menampilkan status berhasil.
- Browser print media: logo `naturalWidth: 734`, identitas tampil, tabel
  ringkasan 4 baris × 11 kolom, 4 rincian, dan disclaimer tampil.

## Acceptance test A1–E4

| ID | Hasil | Bukti |
|---|---|---|
| A1 | PASS | Browser: simpan, ekspor CSV/JSON, impor JSON; angka tetap sama. Uji JSON round-trip lulus. |
| B1 | PASS | Tes menolak komponen biaya kosong; produksi 100 tanpa biaya tidak valid. |
| B2 | PASS | Tes komponen biaya kosong menyertakan label BOP. |
| B3 | PASS | Tes BBB tanpa satuan menolak dengan identitas baris. |
| C1 | PASS | Tes dan browser: `2 × 15.000 × 2 = Rp60.000`. |
| C2 | PASS | Tes dan browser: `900.000 / 3.000 × 100 = Rp30.000`. |
| C3 | PASS | Tes dan browser: BOP langsung tanpa keterangan ditolak. |
| D1 | PASS | Storage kosong dimuat dengan empat data contoh; HPP/margin diuji tepat. |
| D2 | PASS | Seeder idempoten; pembukaan ulang tidak menggandakan empat record. |
| E1 | PASS | Browser: filter periode=4, produk=1, kategori=1; uji filter juga lulus. |
| E2 | PASS | Browser/tes: CSV memuat ringkasan dan detail; empat total, HPP, margin sama dengan tabel. |
| E3 | PASS | Browser/tes: record rusak dilewati, record valid tetap tampil, jumlah rusak dilaporkan. |
| E4 | PASS | `npm test`: 53/53 lulus; `npm run build`: lulus; test SPEC yang ada tetap lulus. |

### Output akhir `npm test` (apa adanya)

```text
> test
> node --test test/calc.test.js test/storage.test.js test/ui-layout.test.js test/seeder.test.js test/report.test.js

✔ Kopsu Aren menghasilkan HPP dan margin sesuai kasus uji (2.6075ms)
✔ Americano Ice menghasilkan HPP dan margin sesuai kasus uji (0.1972ms)
✔ Red Velvet menghasilkan HPP dan margin sesuai kasus uji (0.145ms)
✔ Rice Bowl menghasilkan HPP dan margin sesuai kasus uji (0.1822ms)
✔ qty tidak boleh kosong, nol, negatif, atau pecahan (0.24ms)
✔ biaya negatif atau bukan angka ditolak (0.1424ms)
✔ subtotal biaya menghitung jumlah dikali tarif dan menangani baris kosong (1.2529ms)
✔ TBP nol menghasilkan komposisi nol tanpa pembagian tak terdefinisi (0.1921ms)
✔ target margin 40 persen menghasilkan Rp21666.67 dan saran Rp22000 (0.2685ms)
✔ penyusutan bulanan dihitung dari harga alat, nilai sisa, dan umur (0.265ms)
✔ struk menghitung total, komposisi, HPP, dan margin untuk empat menu (1.1159ms)
✔ struk menolak komponen biaya yang tidak memiliki baris valid (0.3631ms)
✔ struk menolak baris BBB tanpa satuan dengan identitas baris (0.2754ms)
✔ BTKL mengalokasikan pekerja berdasarkan tarif per jam dan durasi sesi (0.6171ms)
✔ BOP alokasi menghitung tarif periode dikali dasar sesi (0.6867ms)
✔ BOP langsung tanpa keterangan ditolak secara spesifik (0.4396ms)
✔ struk memberi saran Rp22000 untuk Red Velvet dengan target margin 40 persen (2.2836ms)
✔ struk tidak menghasilkan harga simulasi tak hingga (0.4225ms)
✔ filter riwayat menerapkan periode, produk, dan kategori bersama-sama (1.4854ms)
✔ ringkasan riwayat mengikuti rumus produksi dan kategori produk (1.9651ms)
✔ riwayat kosong diisi empat simulasi Desember 2026 dengan hasil wajib (5.3762ms)
✔ seeder tidak menggandakan atau menimpa riwayat ketika halaman dibuka ulang (1.5081ms)
✔ seeder mempertahankan data user dan muat ulang contoh mengganti setelah konfirmasi UI (2.9676ms)
✔ JSON ekspor dapat diimpor kembali sebagai model versi 1 (4.3738ms)
✔ normalisasi hanya mengambil field model yang diizinkan (0.5817ms)
✔ impor menolak skema, nilai biaya, dan path foto yang tidak valid (1.123ms)
✔ data BTKL lama per jam dimigrasikan dan satuan bulan ditolak jelas (0.4044ms)
✔ penyimpanan BOP mempertahankan alokasi dan mewajibkan keterangan langsung (0.5901ms)
✔ BOP lama dikonversi ke nominal langsung dengan catatan migrasi (0.2587ms)
✔ penyimpanan mengharuskan biaya tiap komponen dan mengabaikan baris kosong total (0.5715ms)
✔ penyimpanan menolak BBB tanpa satuan dengan nomor baris (0.2177ms)
✔ impor menolak JSON yang melewati batas ukuran (3.9999ms)
✔ CSV mengamankan sel formula dan mengutip teks berseparator (2.132ms)
✔ CSV ekspor mencantumkan ringkasan biaya dan hasil (0.3902ms)
✔ CSV ringkasan membulatkan margin sesuai presisi tabel laporan (0.3161ms)
✔ riwayat melewati record rusak dan melaporkan jumlahnya (0.9155ms)
✔ hapus satu record mempertahankan record valid lain dan menghitung yang rusak (0.9737ms)
✔ riwayat menyimpan snapshot bertanggal terbaru dan memuatnya kembali (0.3903ms)
✔ riwayat yang rusak atau tidak dapat dibaca menghasilkan galat yang jelas (0.2402ms)
✔ storage yang gagal menulis menghasilkan galat yang dapat ditampilkan (0.2138ms)
✔ draft mempertahankan isian mentah yang belum lengkap (0.6013ms)
✔ draft menolak versi dan tipe field yang tidak didukung (0.2066ms)
✔ draft dapat disimpan, dimuat, dan dihapus dari penyimpanan sesi (0.3026ms)
✔ pergantian produk hanya meminta konfirmasi jika draft berbeda dan belum disimpan (0.1228ms)
✔ empat produk memiliki path foto kalkulator yang sesuai (0.0909ms)
✔ galat penyimpanan draft ditampilkan dengan jelas (0.1871ms)
✔ navigasi mobile memulai dengan tab Usaha terlihat dan aktif (0.822ms)
✔ kartu menu desktop tidak memakai pembesaran foto dan menyediakan pemanjangan kartu (8.0994ms)
✔ empat kartu menu desktop memakai satu baris dengan lebar sama (1.49ms)
✔ foto produk memakai aset yang dibundel Vite, bukan path source mentah (2.2559ms)
✔ laporan menyediakan filter, tabel ringkasan, dan rincian cetak (2.1918ms)
✔ galat muat riwayat membersihkan tabel yang ada dan menonaktifkan ekspor (1.0541ms)
✔ README mendokumentasikan instalasi, dev, build, dan preview dist (0.8317ms)
ℹ tests 53
ℹ suites 0
ℹ pass 53
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 218.0823
```

### Output akhir `npm run build` (apa adanya)

```text
> build
> vite build

vite v8.4.5 building client environment for production...
transforming...
✓ 346 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                                      5.24 kB │ gzip:  1.30 kB
dist/kalkulator.html                                18.42 kB │ gzip:  3.78 kB
dist/assets/americano-ice-CYT4FwVi.jpg              85.31 kB
dist/assets/logo-puskot-transparan-C3ldECAS.png     87.38 kB
dist/assets/kopsu-aren-cN17DMoT.jpg                 97.69 kB
dist/assets/red-velvet-milkshake-BEIkWfT4.jpg      100.45 kB
dist/assets/rice-bowl-chicken-cheese-ASgZyrN9.jpg  160.29 kB
dist/assets/animate-8jyTzWKu.css                    19.02 kB │ gzip:  4.13 kB
dist/assets/kalkulator--8bsTdja.js                  34.86 kB │ gzip: 10.58 kB
dist/assets/animate-CdHJOdFy.js                    100.99 kB │ gzip: 35.57 kB
dist/assets/index-DmFzcyq6.js                      140.10 kB │ gzip: 51.82 kB

✓ built in 275ms
```
