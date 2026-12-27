# SPEC: Spesifikasi Teknis dan Akuntansi

> Pintu masuk: [INDEX.md](INDEX.md). Baca hanya bagian yang dirujuk. Isi: cara hitung dan data. Sumber tunggal rumus dan angka uji.
> Terkait: kebutuhan di [PRD.md](PRD.md) bagian 5.

## 1. Arsitektur
Aplikasi statis (HTML, CSS, JavaScript modul) tanpa backend. Logika hitung berada di `calc.js` sebagai fungsi murni, terpisah dari tampilan agar dapat diuji.

```
index.html
kalkulator.html
css/style.css
js/calc.js      js/ui.js      js/storage.js      js/motion.js
js/number-format.js
assets/foto/
test/calc.test.js
```

`index.html` hanya memuat landing dan daftar menu; `kalkulator.html` memuat formulir, hasil, laporan, serta navigasi F10. Kartu menu membuka `kalkulator.html?produk={id}`. Beranda pada navigasi kalkulator membuka kembali `index.html`.

Pemisahan halaman dan penyimpanan draft tidak mengubah `calc.js`, rumus, atau aturan akuntansi.

## 2. Model data
```json
{
  "schemaVersion": 1,
  "usaha": { "nama": "KOPI.PUSKOT", "lokasi": "Banjarmasin", "periode": "2027-01" },
  "produk": { "id": "kopsu-aren", "nama": "Kopsu Aren", "satuan": "Cup", "foto": "assets/img/menu/kopsu-aren.jpg", "hargaJual": 20000 },
  "qtyProduksi": 600,
  "bahan": [{ "nama": "Biji kopi", "qty": 10800, "satuan": "g", "harga": 200 }],
  "btkl": [{ "nama": "Barista", "jumlah": 1, "satuan": "bulan", "tarif": 1800000 }],
  "bop": [{ "nama": "Kemasan", "jumlah": 600, "tarif": 1500 }]
}
```

Draft aktif disimpan terpisah dari riwayat pada `sessionStorage` selama tab terbuka. Bentuk draft versi 1 menyimpan ID produk, status perubahan, dan nilai mentah tiap isian/baris agar isian yang belum lengkap juga dapat dipulihkan; draft bukan data ekspor dan tidak mengubah model perhitungan v1. Riwayat tersimpan tetap menggunakan penyimpanan lokal yang sudah ada. Memilih kartu dengan produk berbeda saat draft berisi perubahan yang belum disimpan harus meminta konfirmasi; batal mempertahankan draft dan tetap di landing, sedangkan konfirmasi mengganti draft dengan produk yang dipilih. Perpindahan halaman tanpa memilih produk lain tidak mengganti isian.

## 3. Rumus
- BBB = jumlah (qty x harga satuan)
- BTKL = jumlah (jam atau shift x tarif)
- BOP = jumlah seluruh biaya overhead
- Total biaya produksi (TBP) = BBB + BTKL + BOP
- HPP per unit = TBP / Qty produksi
- Komposisi = komponen / TBP x 100%
- Margin = (harga jual - HPP) / harga jual
- Markup = (harga jual - HPP) / HPP
- Harga dari target margin = HPP / (1 - margin), dengan margin 0 sampai kurang dari 100%
- Penyusutan per bulan = (harga alat - nilai sisa) / umur manfaat dalam bulan

## 4. Aturan akuntansi
- Metode full costing. Biaya pemasaran dan administrasi tidak masuk HPP.
- Bahan baku diisi sesuai pemakaian, bukan jumlah pembelian.
- Biaya bersama (BTKL, listrik, air/gas, penyusutan) wajib dialokasikan antarproduk. Dasar default adalah jumlah unit. Biaya tidak boleh dibebankan penuh ke setiap produk.
- Kemasan dicatat di BOP, hanya sekali, dan tidak diulang di bahan baku.

## 5. Validasi
| Kondisi | Perilaku |
|---|---|
| Qty produksi kosong, 0, negatif, atau pecahan | HPP tidak dihitung, tampilkan notifikasi cara memperbaiki |
| Qty bahan kosong, nol, negatif, atau bukan angka | Subtotal dan HPP tidak dihitung untuk baris tersebut; qty bahan pecahan positif valid |
| Biaya negatif atau bukan angka | Tolak pada baris tersebut |
| Format angka meragukan saat diketik atau ditempel, misalnya `1,500.00` | Tolak dengan pesan format, jangan ditebak, nilai sebelumnya dipertahankan dan tidak dihitung |
| TBP = 0 | Komposisi tampil 0%, tanpa pembagian nol |
| Harga jual di bawah HPP | Tampilkan peringatan rugi |
| Penyimpanan gagal atau penuh | Beri tahu pengguna, data di layar tetap ada |

Pembulatan hanya dilakukan saat ditampilkan. Saran harga jual dibulatkan ke atas kelipatan Rp500.

## 6. Kasus uji (angka contoh, 1 bulan)
Asumsi: produksi total 1.500 unit, BTKL bersama Rp4.500.000 (Rp3.000 per unit), BOP bersama Rp1.500.000 (Rp1.000 per unit).

Resep per unit:
| Produk | Bahan baku | BBB | Kemasan |
|---|---|---|---|
| Kopsu Aren | Kopi 18 g x 200; susu 120 ml x 20; aren 30 ml x 40 | 7.200 | 1.500 |
| Americano Ice | Kopi 18 g x 200; air minum 200 ml x 1 | 3.800 | 1.500 |
| Red Velvet | Bubuk 30 g x 150; susu 150 ml x 20 | 7.500 | 1.500 |
| Rice Bowl | Beras 100 g x 16; ayam 100 g x 45; keju 20 g x 120; bumbu 1.500 | 10.000 | 2.000 |

Hasil yang harus keluar (Rupiah):
| Produk | Qty | BBB | BTKL | BOP | TBP | HPP/unit | Margin |
|---|---|---|---|---|---|---|---|
| Kopsu Aren | 600 | 4.320.000 | 1.800.000 | 1.500.000 | 7.620.000 | 12.700 | 36,50% |
| Americano Ice | 300 | 1.140.000 | 900.000 | 750.000 | 2.790.000 | 9.300 | 53,50% |
| Red Velvet | 240 | 1.800.000 | 720.000 | 600.000 | 3.120.000 | 13.000 | 13,33% |
| Rice Bowl | 360 | 3.600.000 | 1.080.000 | 1.080.000 | 5.760.000 | 16.000 | 27,27% |
| Total | 1.500 | 10.860.000 | 4.500.000 | 3.930.000 | 19.290.000 | | |

Uji tambahan: Red Velvet dengan target margin 40% menghasilkan Rp21.666,67, disarankan Rp22.000.

## 7. Penyimpanan dan ekspor
- `localStorage` kunci `puskot.hpp.v1`, riwayat berupa daftar salinan perhitungan bertanggal.
- CSV: UTF-8, satu baris per item biaya, sel berawalan `= + - @` diamankan.
- JSON: sesuai model data, dapat diimpor kembali.
- PDF: melalui dialog cetak peramban dengan stylesheet cetak.
- Nilai angka pada model, `localStorage`, draft, JSON, dan CSV adalah angka mentah tanpa pemisah ribuan; format tampilan input diatur bagian 11 dan tidak mengubah isi penyimpanan atau ekspor.

## 8. Navigasi utama (F10)
- Pada lebar viewport 1024 px ke atas, tampilkan sidebar tetap di kiri dengan tautan Beranda, Usaha & Produk, Bahan Baku, BTKL, BOP, Produksi, Hasil HPP, dan Laporan.
- Di bawah 1024 px, tampilkan bottom bar dengan Beranda, Input, Hasil, dan Laporan. Menu Input menampilkan tab Usaha, Bahan, BTKL, BOP, dan Produksi.
- Tandai menu aktif dengan warna dan penanda bentuk yang terlihat, bukan warna saja. Semua kontrol navigasi berlabel, berukuran target sentuh minimal 44 x 44 px, dan dapat dioperasikan dengan keyboard.
- Navigasi hanya mengubah panel yang terlihat; panel dan DOM form tetap terpasang agar isian saat ini tidak hilang ketika berpindah menu. F10 tidak menambah skema data, migrasi, atau penyimpanan baru.
- Pada ponsel, beri ruang konten sebesar bottom bar ditambah `safe-area-inset-bottom`. Saat keyboard virtual terbuka, posisi navigasi menyesuaikan visual viewport dan tidak menutupi kontrol yang sedang digunakan.
- Tata letak diuji pada lebar 360, 768, 1024, dan 1280 px; sidebar, bottom bar, konten, dan struk HPP tidak boleh saling menutupi.
- Gunakan Motion untuk transisi navigasi berdurasi 150–250 ms. Matikan transisi saat `prefers-reduced-motion: reduce`.
- Sembunyikan sidebar, bottom bar, dan tab navigasi di stylesheet cetak/PDF.
- F10 hanya mengatur navigasi dan presentasi. Model data versi 1, penyimpanan, serta seluruh rumus pada bagian 3 tidak berubah.

## 9. Data demo per menu (F11)
### 9.1 Perilaku
- Halaman `kalkulator.html` memiliki tombol `Isi Data Demo` yang terlihat tanpa membuka panel tersembunyi, ditempatkan pada panel Usaha & Produk dekat pemilih produk.
- Satu klik mengisi form dengan data demo simulasi Januari 2027 untuk produk yang sedang dipilih pada `#product-select`. Hanya satu menu yang diisi; tombol tidak pernah mengisi empat menu sekaligus dan tidak berjalan otomatis.
- Pengguna dapat mengganti menu pada pemilih produk lalu menekan tombol lagi untuk mengisi data demo menu tersebut.
- Data demo mengganti isi form saat ini: periode usaha `2027-01`, identitas produk (id, nama, satuan, harga jual), jumlah produksi, baris BBB, baris BTKL, dan baris BOP. Nama usaha dan lokasi yang sedang tampil tidak diubah. Target margin tidak diubah. Foto produk mengikuti menu yang dipilih.
- Setelah form terisi, ringkasan biaya, struk HPP, komposisi, margin, markup, dan simulasi harga langsung diperbarui memakai `calculateReceipt` yang sudah ada.
- Semua field tetap dapat diedit manual setelah terisi dan hasil berubah mengikuti editan. Label `Data biaya: simulasi/estimasi` tetap tampil.
- Setelah data demo berhasil dimuat, tampilkan notifikasi pop up beranimasi dengan teks persis `Data Demo Menu {menu} berhasil dimuat`, dengan `{menu}` diganti nama produk yang dimuat (contoh: `Data Demo Menu Kopsu Aren berhasil dimuat`). Notifikasi tidak tampil bila pengguna membatalkan konfirmasi atau pengisian gagal.
- Notifikasi bersifat non-modal: tidak memindahkan fokus, tidak menghalangi pengisian form atau tombol lain, memakai `role="status"` dan `aria-live="polite"`, tampil sekitar 4 detik atau sampai ditutup, dan tampil ulang dengan teks menu terbaru saat data demo dimuat lagi. Tampilan dan animasinya mengikuti DESIGN bagian 4-5 dan mati saat `prefers-reduced-motion: reduce`.
- Tombol hanya mengubah form dan draft sesi. Tombol tidak memanggil penyimpanan riwayat, tidak menghapus, menimpa, atau menggandakan riwayat, dan tidak mengubah data contoh Desember 2026. Penyimpanan data demo ke riwayat hanya terjadi saat pengguna menekan tombol Simpan yang sudah ada.
- Data demo disimpan terpisah dari `seeder.js` dalam modul `js/demo-data.js` dan tidak ditambahkan ke `SAMPLE_CALCULATIONS`.

### 9.2 Aturan konfirmasi dan draft
- Sebelum mengganti isi form, tombol memeriksa apakah form berisi isian pengguna yang belum disimpan (perubahan manual yang belum disimpan, termasuk perubahan manual atas data demo).
- Bila ada isian pengguna yang belum disimpan, tampilkan konfirmasi. Batal mempertahankan seluruh isi form dan hasil; setuju mengganti form dengan data demo menu terpilih.
- Bila form kosong (belum ada isian biaya maupun jumlah produksi yang bermakna dan belum ada perubahan manual) atau form baru saja diisi data demo, tombol langsung mengganti form tanpa konfirmasi.
- Setelah data demo diisi, form dianggap bersih dari perubahan manual sehingga klik data demo berikutnya (termasuk setelah mengganti menu) langsung mengganti tanpa konfirmasi sampai pengguna mengedit field secara manual.
- Draft sesi diperbarui setelah pengisian data demo agar isian demo tetap ada saat berpindah halaman atau panel. Draft tetap memakai `puskot.hpp.draft.v1` dan bentuk draft versi 1.

### 9.3 Data demo simulasi Januari 2027
Semua nilai biaya dalam Rupiah. Titik adalah pemisah ribuan dan koma adalah desimal. `periode` selalu `2027-01`. Nama bahan dan nama biaya ditulis persis seperti tabel. Satuan bahan memakai `gram` atau `ml`; satuan produk memakai `Cup` atau `Bowl`.

#### 9.3.1 Kopsu Aren
Identitas: id `kopsu-aren`, nama `Kopsu Aren`, satuan `Cup`, harga jual Rp20.000, jumlah produksi 120.

BBB:

| Bahan | Qty | Satuan | Harga satuan | Subtotal |
|---|---:|---|---:|---:|
| Biji kopi (blend espresso) | 2.160 | gram | 200 | 432.000 |
| Susu UHT | 14.400 | ml | 22 | 316.800 |
| Gula aren cair | 2.400 | ml | 65 | 156.000 |
| Es kristal | 12.000 | gram | 2 | 24.000 |
| Total BBB | | | | 928.800 |

BTKL:

| Posisi | Pekerja | Tarif per jam | Durasi (jam) | Catatan konversi | Subtotal |
|---|---:|---:|---:|---|---:|
| Barista | 2 | 16.000 | 2,5 | Tarif dari gaji simulasi Rp2.560.000/bulan / 160 jam | 80.000 |

BOP:

| Nama biaya | Kategori | Mode | Parameter | Dasar alokasi | Subtotal |
|---|---|---|---|---|---:|
| Cup, lid & sedotan | Bahan Penolong | Langsung | Nominal Rp156.000; keterangan "120 cup x Rp1.300" | - | 156.000 |
| Listrik mesin espresso & grinder | Variabel | Alokasi | Total periode Rp660.000; dasar periode 3.000; dasar sesi 120 | Total unit semua menu periode ini | 26.400 |
| Penyusutan mesin espresso & grinder | Tetap | Alokasi | Total periode Rp900.000; dasar periode 3.000; dasar sesi 120 | Total unit semua menu periode ini | 36.000 |
| Air & bahan pembersih | Variabel | Alokasi | Total periode Rp300.000; dasar periode 3.000; dasar sesi 120 | Total unit semua menu periode ini | 12.000 |
| Penyusutan peralatan pendukung | Tetap | Alokasi | Total periode Rp600.000; dasar periode 3.000; dasar sesi 120 | Total unit semua menu periode ini | 24.000 |
| Total BOP | | | | | 254.400 |

#### 9.3.2 Americano Ice
Identitas: id `americano-ice`, nama `Americano Ice`, satuan `Cup`, harga jual Rp20.000, jumlah produksi 120.

BBB:

| Bahan | Qty | Satuan | Harga satuan | Subtotal |
|---|---:|---|---:|---:|
| Biji kopi (blend espresso) | 2.040 | gram | 200 | 408.000 |
| Air mineral | 24.000 | ml | 1,5 | 36.000 |
| Es kristal | 12.000 | gram | 2 | 24.000 |
| Total BBB | | | | 468.000 |

BTKL:

| Posisi | Pekerja | Tarif per jam | Durasi (jam) | Catatan konversi | Subtotal |
|---|---:|---:|---:|---|---:|
| Barista | 2 | 16.000 | 1,75 | Tarif dari gaji simulasi Rp2.560.000/bulan / 160 jam | 56.000 |

BOP sama persis dengan Kopsu Aren pada 9.3.1 (lima baris, seluruh parameter, dasar alokasi, keterangan, dan total BOP Rp254.400).

#### 9.3.3 Red Velvet Milkshake
Identitas: id `red-velvet-milkshake`, nama `Red Velvet Milkshake`, satuan `Cup`, harga jual Rp15.000, jumlah produksi 100.

BBB:

| Bahan | Qty | Satuan | Harga satuan | Subtotal |
|---|---:|---|---:|---:|
| Powder red velvet | 2.000 | gram | 100 | 200.000 |
| Susu UHT | 12.000 | ml | 22 | 264.000 |
| Es krim vanilla | 4.000 | gram | 50 | 200.000 |
| Susu kental manis | 1.000 | ml | 45 | 45.000 |
| Taburan bubuk red velvet | 500 | gram | 100 | 50.000 |
| Es kristal | 8.000 | gram | 2 | 16.000 |
| Total BBB | | | | 775.000 |

BTKL:

| Posisi | Pekerja | Tarif per jam | Durasi (jam) | Catatan konversi | Subtotal |
|---|---:|---:|---:|---|---:|
| Barista | 2 | 16.000 | 2 | Tarif dari gaji simulasi Rp2.560.000/bulan / 160 jam | 64.000 |

BOP:

| Nama biaya | Kategori | Mode | Parameter | Dasar alokasi | Subtotal |
|---|---|---|---|---|---:|
| Cup, lid & sedotan | Bahan Penolong | Langsung | Nominal Rp130.000; keterangan "100 cup x Rp1.300" | - | 130.000 |
| Listrik blender | Variabel | Alokasi | Total periode Rp165.000; dasar periode 3.000; dasar sesi 100 | Total unit semua menu periode ini | 5.500 |
| Penyusutan blender & freezer | Tetap | Alokasi | Total periode Rp495.000; dasar periode 3.000; dasar sesi 100 | Total unit semua menu periode ini | 16.500 |
| Air & bahan pembersih | Variabel | Alokasi | Total periode Rp300.000; dasar periode 3.000; dasar sesi 100 | Total unit semua menu periode ini | 10.000 |
| Penyusutan peralatan pendukung | Tetap | Alokasi | Total periode Rp600.000; dasar periode 3.000; dasar sesi 100 | Total unit semua menu periode ini | 20.000 |
| Total BOP | | | | | 182.000 |

#### 9.3.4 Rice Bowl Chicken Cheese
Identitas: id `rice-bowl-chicken-cheese`, nama `Rice Bowl Chicken Cheese`, satuan `Bowl`, harga jual Rp22.000, jumlah produksi 60.

BBB:

| Bahan | Qty | Satuan | Harga satuan | Subtotal |
|---|---:|---|---:|---:|
| Beras | 3.600 | gram | 16 | 57.600 |
| Ayam fillet | 3.600 | gram | 50 | 180.000 |
| Tepung bumbu | 900 | gram | 28 | 25.200 |
| Saus keju | 1.200 | gram | 88 | 105.600 |
| Kentang goreng beku | 1.800 | gram | 38 | 68.400 |
| Coleslaw (kol, wortel, mayo) | 1.500 | gram | 30 | 45.000 |
| Selada | 600 | gram | 32 | 19.200 |
| Cabai & wijen (garnish) | 240 | gram | 55 | 13.200 |
| Minyak goreng | 900 | ml | 22 | 19.800 |
| Bumbu marinasi & bawang | 600 | gram | 33 | 19.800 |
| Total BBB | | | | 553.800 |

BTKL:

| Posisi | Pekerja | Tarif per jam | Durasi (jam) | Catatan konversi | Subtotal |
|---|---:|---:|---:|---|---:|
| Koki | 1 | 19.000 | 2,5 | Tarif dari gaji simulasi Rp3.040.000/bulan / 160 jam | 47.500 |

BOP:

| Nama biaya | Kategori | Mode | Parameter | Dasar alokasi | Subtotal |
|---|---|---|---|---|---:|
| Bowl kemasan & sendok | Bahan Penolong | Langsung | Nominal Rp78.000; keterangan "60 bowl x Rp1.300" | - | 78.000 |
| Gas LPG dapur | Variabel | Alokasi | Total periode Rp330.000; dasar periode 500; dasar sesi 60 | Total bowl makanan periode ini | 39.600 |
| Listrik rice cooker | Variabel | Alokasi | Total periode Rp165.000; dasar periode 3.000; dasar sesi 60 | Total unit semua menu periode ini | 3.300 |
| Penyusutan kompor & freezer | Tetap | Alokasi | Total periode Rp495.000; dasar periode 3.000; dasar sesi 60 | Total unit semua menu periode ini | 9.900 |
| Air & bahan pembersih | Variabel | Alokasi | Total periode Rp300.000; dasar periode 3.000; dasar sesi 60 | Total unit semua menu periode ini | 6.000 |
| Penyusutan peralatan pendukung | Tetap | Alokasi | Total periode Rp600.000; dasar periode 3.000; dasar sesi 60 | Total unit semua menu periode ini | 12.000 |
| Total BOP | | | | | 148.800 |

### 9.4 Hasil wajib
Dihitung dari rumus bagian 3 tanpa rumus baru. Pembulatan hanya saat ditampilkan.

| Produk | BBB | BTKL | BOP | Total Biaya Produksi | HPP per unit | Margin | Markup |
|---|---:|---:|---:|---:|---:|---:|---:|
| Kopsu Aren | 928.800 | 80.000 | 254.400 | 1.263.200 | 10.526,67 | 47,37% | 89,99% |
| Americano Ice | 468.000 | 56.000 | 254.400 | 778.400 | 6.486,67 | 67,57% | 208,32% |
| Red Velvet Milkshake | 775.000 | 64.000 | 182.000 | 1.021.000 | 10.210,00 | 31,93% | 46,91% |
| Rice Bowl Chicken Cheese | 553.800 | 47.500 | 148.800 | 750.100 | 12.501,67 | 43,17% | 75,98% |

Uji tindak lanjut: Kopsu Aren dengan data demo yang sama dan harga jual diubah manual menjadi Rp22.000 menghasilkan margin 52,15%.

### 9.5 Dampak ke data lama dan rumus
- Rumus: tidak ada perubahan pada `js/calc.js`, rumus bagian 3, atau kasus uji bagian 6. Data demo dihitung dengan `calculateReceipt` yang sudah ada; tidak boleh ada perhitungan ulang di tampilan.
- Model data: tetap `schemaVersion: 1` dan bentuk model versi 1. Data demo memakai bentuk BTKL dan BOP yang sudah didukung storage saat ini. Tidak ada field wajib baru dan tidak ada migrasi.
- Data lama: kunci `localStorage` `puskot.hpp.v1`, kunci status seeder `puskot.hpp.seeded.v1`, dan draft `puskot.hpp.draft.v1` tidak berubah. Empat data contoh Desember 2026 di `seeder.js` tidak diubah, tidak dihapus, tidak digandakan, dan tidak ikut terisi otomatis saat data demo dipakai. Muat ulang data contoh tetap berperilaku seperti sebelumnya.
- Riwayat: menekan tombol data demo tidak menulis ke `localStorage`. Riwayat hanya bertambah ketika pengguna menekan Simpan; record demo yang disimpan berperiode `2027-01` dan tidak menimpa record `2026-12`.
- Ekspor/impor: record demo yang disimpan harus lolos `createCalculationHistoryCSV`, `createCalculationCSV`, `serializeCalculationJSON`, dan `parseCalculationJSON` tanpa error karena memakai model versi 1 yang sama. CSV/JSON data lama tidak berubah formatnya.

### 9.6 Uji otomatis
- Uji data demo keempat menu: periode `2027-01`, jumlah produksi, harga jual, isi baris, lalu `calculateReceipt` menghasilkan BBB, BTKL, BOP, total biaya produksi, HPP, margin, dan markup sesuai 9.4.
- Uji pengisian data demo tidak mengubah riwayat lama: riwayat yang sudah berisi empat data contoh Desember 2026 tetap sama setelah data demo diambil/dipakai; menyimpan data demo menambah satu record tanpa menimpa atau menggandakan data lama.
- Uji simpan dan ekspor data demo: menjalankan fungsi simpan riwayat yang ada lalu ekspor CSV, ekspor JSON, dan impor kembali JSON tanpa error serta dengan angka yang sama.
- Uji aturan form: form kosong dan form yang baru diisi data demo langsung diganti; perubahan manual yang belum disimpan memicu konfirmasi; batal mempertahankan form.
- Uji notifikasi pop up: teks `Data Demo Menu {menu} berhasil dimuat` memakai nama menu yang sedang dipilih, tampil setelah pengisian berhasil, dan tidak tampil saat konfirmasi dibatalkan.
- `npm test` dan `npm run build` lulus setelah implementasi. Uji baru berada di `test/demo-data.test.js` dan terdaftar pada skrip `test` di `package.json`.

## 10. Redesign navigasi dan tipografi (F12)
### 10.1 Ruang lingkup dan batas
- Perubahan hanya pada presentasi: `index.html`, `kalkulator.html`, `css/style.css`, `js/navigation.js` untuk indikator dan umpan balik icon rail, `js/motion.js` hanya untuk target anchor `#menu`, `package.json`/`package-lock.json` untuk font, uji layout, dan dokumen.
- `js/calc.js`, `js/storage.js`, `js/seeder.js`, `js/report.js`, `js/demo-data.js`, `js/product.js`, `js/ui.js`, dan `js/landing.js` tidak diubah. Seluruh ID field, peran ARIA, atribut `data-nav-target`, `aria-controls`, dan perilaku panel yang sudah ada dipertahankan; satu-satunya ID landing yang berubah adalah target papan menu dari `menu-board` menjadi `menu`.
- Tidak menambah pustaka animasi. Motion, GSAP, Lenis, dan transisi CSS tetap menjadi satu-satunya alat gerak. Tidak ada emoji, gradien ungu-biru, atau glassmorphism.
- Logo memakai berkas `assets/img/logo-puskot-transparan.png` yang sudah ada tanpa digambar ulang, diwarnai ulang, atau diregangkan. Token warna dan foto menu tidak berubah.

### 10.2 Icon rail desktop
- Pada viewport `min-width: 64rem` (1024 px), `.desktop-sidebar` menjadi rail tetap di kiri selebar 4.5rem (`--rail-width: 4.5rem`) dengan latar token kertas dan garis tepi kanan. Konten kalkulator bergeser mengikuti lebar rail dan tidak tertutup olehnya.
- Rail memuat tautan merek ke `./index.html` dengan logo KOPI.PUSKOT dari `assets/img/logo-puskot-transparan.png` di bagian atas, ditampilkan sekitar 2.5rem dengan `object-fit: contain` tanpa digambar ulang atau diregangkan, `aria-label="KOPI.PUSKOT, beranda"`, dan tooltip `KOPI.PUSKOT`.
- Rail memuat delapan kontrol: Beranda, Usaha & Produk, Bahan Baku, BTKL, BOP, Produksi, Hasil HPP, dan Laporan. Setiap kontrol menampilkan ikon garis SVG 24 px (`aria-hidden="true"`, `focusable="false"`) dan label mikro selalu terlihat di bawah ikon dengan ukuran sekitar 0.625rem, rata tengah, boleh membungkus paling banyak dua baris. Label mikro dan tooltip memakai `aria-hidden="true"` agar nama aksesibel tidak ganda; kontrol tetap memiliki `aria-label` sesuai nama lengkap dan target minimal 44 x 44 px.
- Nama lengkap kontrol juga ditampilkan sebagai tooltip di sisi kanan ikon saat hover atau fokus keyboard. Tooltip tidak menangkap pointer dan tidak terpotong oleh rail. Label mikro memastikan kontrol langsung terbaca tanpa hover saat presentasi, sedangkan tooltip dan `aria-label` tetap dipertahankan.
- Keadaan aktif ditandai `aria-current="page"`, warna sungai pada ikon dan latar lembut, serta penanda bentuk berupa batang indikator di tepi kiri rail. Indikator tidak boleh hanya bergantung pada warna.
- `js/navigation.js` memakai `animate` dari `motion` yang sudah diimpor untuk menggeser indikator aktif dan memberi umpan balik halus pada ikon saat hover atau fokus, berdurasi 150–220 ms. Indikator menyesuaikan posisi saat panel aktif berubah dan saat ukuran viewport berubah.
- Saat `prefers-reduced-motion: reduce`, seluruh animasi rail dihentikan, transform direset, indikator langsung dipindahkan tanpa animasi, dan transisi CSS dimatikan. Saat `max-width: 63.999rem`, rail disembunyikan dan navigasi bawah mobile yang sudah ada tetap berfungsi tanpa perubahan perilaku.

### 10.3 Navbar floating pill
- `.app-header` di `index.html` dan `kalkulator.html` diganti satu komponen navbar `header.floating-navbar`. Navbar berisi:
  - tautan merek ke `./index.html` dengan logo yang sudah ada dan wordmark `KOPI.PUSKOT`; tautan memiliki `aria-label="KOPI.PUSKOT, beranda"`;
  - `nav.navbar-links` berlabel `Navigasi utama` dengan tautan `Beranda` dan `Menu`. Di landing, `Beranda` menuju `./index.html` dengan `aria-current="page"` dan `Menu` menuju `#menu`. Di kalkulator, `Beranda` menuju `./index.html` dan `Menu` menuju `./index.html#menu`;
  - tombol aksi utama `.navbar-cta`: tautan `Hitung HPP` menuju `./kalkulator.html` di landing, dan tombol `Lihat Hasil` dengan `data-nav-target="result"` di kalkulator sehingga memakai navigasi panel yang sudah ada.
- Navbar berbentuk pill (`border-radius: 999px`), melayang dengan jarak dari tepi atas viewport (`top: max(0.75rem, env(safe-area-inset-top))`), berjarak dari tepi kiri-kanan, dan memakai latar pekat, garis tepi, serta bayangan lembut. Dilarang memakai latar transparan, `backdrop-filter`, atau gradien. Teks dan tombol harus memenuhi kontras WCAG AA di atas latar apa pun.
- Section papan menu landing memakai `id="menu"` sehingga tautan `./index.html#menu` dan `#menu` menunjuk target nyata; kelas `.menu-board`, judul, dan pengaturan animasi tetap.
- Navbar ditempatkan dalam alur dokumen sebagai elemen sticky di bagian atas `.app-shell`/`.calculator-main`, dengan ruang aman atas pada halaman dan `scroll-padding-top` pada `html` agar konten awal, target anchor `#menu`, dan panel tidak tertutup navbar. Di desktop kalkulator, navbar berada di area konten di kanan rail dan tidak menimpa rail.
- Pada lebar 360 px, seluruh isi pill tetap berada dalam satu baris tanpa tumpang tindih atau terpotong: logo tetap tampil, wordmark boleh disembunyikan di bawah 36rem, tautan dan tombol aksi memakai `white-space: nowrap`, padding rapat, dan tinggi target minimal 44 px. Tata letak diuji pada 360, 768, 1024, dan 1280 px.
- Judul halaman: heading hero landing dan judul halaman di `page-intro` kalkulator menjadi satu-satunya `h1` di halamannya. Tidak ada `h1` tambahan di navbar.
- Foto Kopsu Aren di `.landing-visual` memakai foto yang sama (`assets/img/menu/kopsu-aren.jpg`, sumber 1200 x 1200) dengan rasio tampilan 1:1 agar tidak terpotong paksa, lebar maksimum 30rem, `object-fit: cover`, rata kanan pada desktop, dan rata tengah dengan lebar maksimum 28rem pada layar di bawah 42rem. Bingkai, sudut membulat, caption, dan `fetchpriority="high"` dipertahankan; berkas foto tidak diubah.
- Toast data demo diposisikan di bawah navbar agar tidak menutupi pill atau tombol aksi; perilaku non-modal, teks, durasi, animasi, aturan reduced motion, dan aturan cetaknya tidak berubah.
- Saat dicetak, `.floating-navbar`, `.desktop-sidebar`, `.mobile-bottom-nav`, `.mobile-input-tabs`, dan `.demo-toast` disembunyikan. Aturan `@page` A4 landscape dan laporan cetak tidak berubah.

### 10.4 Font Geist, angka, dan bukti build Vite
- Paket font yang dipakai adalah `geist` versi terkunci `1.10.0` di dependency produksi, dipasang dengan `npm i geist@1.10.0 --save-exact`. Paket ini mengekspor CSS netral framework `geist/css/sans.css` dan berkas `Geist-Variable.woff2`; impor dilakukan dari `css/style.css` (`@import "geist/css/sans.css";`) sehingga tidak membutuhkan Next.js. Bila build Vite tidak dapat meresolusi ekspor tersebut, fallback yang setara adalah `@fontsource-variable/geist@6.0.1` atau menyalin `Geist-Variable.woff2` ke aset proyek dengan `@font-face` lokal.
- Token `--font-heading` dan `--font-body` memakai `"Geist"` dengan fallback `"Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, Arial, sans-serif`. Tidak boleh ada lagi `Bricolage Grotesque`, `Public Sans`, tautan CDN, `fonts.googleapis.com`, atau `fonts.gstatic.com` di kode sumber.
- `html` dan kontrol form mewarisi `font-variant-numeric: tabular-nums` serta `font-feature-settings: "tnum" 1`. Angka pada input angka, sel tabel laporan, subtotal baris, total biaya, struk, simulasi, dan laporan cetak rata kanan.
- Bukti wajib saat implementasi: `npm run build` berhasil, CSS hasil build memuat `@font-face` Geist dan berkas `.woff2` berada di `dist/assets/`, tidak ada URL font eksternal di `dist/`, dan tidak ada impor `next/font` di keluaran. Hasil build diperiksa sebelum menyatakan M11 selesai.

### 10.5 Dampak ke data lama, rumus, dan fungsi
- Rumus: tidak ada perubahan pada `js/calc.js`, rumus bagian 3, kasus uji bagian 6, atau data demo bagian 9. Seluruh angka HPP, margin, markup, komposisi, dan saran harga tetap sama persis.
- Data: tidak ada perubahan pada model `schemaVersion: 1`, kunci `puskot.hpp.v1`, `puskot.hpp.seeded.v1`, `puskot.hpp.draft.v1`, bentuk draft, atau migrasi. Empat data contoh Desember 2026 dan data demo Januari 2027 tetap utuh.
- Fungsi: tombol `Isi Data Demo` beserta notifikasi toast, simpan riwayat, muat ulang data contoh, filter laporan, ekspor/impor CSV/JSON, cetak A4, draft sesi, dan navigasi panel tidak berubah perilakunya. Pola CSS `.demo-toast` yang diuji tetap dipertahankan.
- Berkas yang diubah saat implementasi: `index.html`, `kalkulator.html`, `css/style.css`, `js/navigation.js`, `js/motion.js`, `package.json`, `package-lock.json`, `test/redesign-layout.test.js`, serta dokumen. Cadangan sebelum perubahan: `backups/backup-hpp-puskot-2026-12-27-222655-sebelum-redesign.zip`.

### 10.6 Uji otomatis dan verifikasi
- Tambah `test/redesign-layout.test.js` dan daftarkan pada skrip `test` di `package.json`. Uji minimal:
  - icon rail: struktur ikon/aria-label/tooltip/label mikro di `kalkulator.html`, logo `assets/img/logo-puskot-transparan.png` pada tautan merek rail, lebar rail, aturan mobile dan cetak, impor Motion yang sudah ada, indikator aktif, dan guard `prefers-reduced-motion`;
  - navbar pill: keberadaan komponen di kedua halaman, logo dan tautan utama, tombol aksi, tautan `Menu` kalkulator ke `./index.html#menu` dengan target `id="menu"` di landing, bentuk pill dan posisi melayang, ruang aman, aturan mobile 360 px, penyembunyian saat cetak, serta aturan hero landing persegi 1:1 dengan lebar maksimum 30rem/28rem tanpa mengubah berkas foto;
  - font Geist: dependency terkunci, impor `geist/css/sans.css`, tidak ada font lama atau CDN, fallback sistem, `tabular-nums`/`tnum`, rata kanan angka, serta berkas `Geist-Variable.woff2` tersedia di paket terpasang.
- `npm test` dan `npm run build` harus lulus. Verifikasi browser pada 360, 768, 1024, dan 1280 px memeriksa rail, tooltip, indikator aktif, navbar tidak menutupi konten, angka utama tidak berubah, data contoh dan data demo tetap bekerja, ekspor berjalan, serta cetak A4 tidak memuat navbar/rail.

## 11. Pemisah ribuan otomatis (F13)
### 11.1 Ruang lingkup dan kolom terdampak
- Perubahan hanya pada presentasi dan pembacaan input: berkas murni baru `js/number-format.js`, integrasi di `js/ui.js`, markup `kalkulator.html`, `css/style.css`, tes, dan dokumen. `js/calc.js`, `js/storage.js`, `js/report.js`, `js/demo-data.js`, `js/seeder.js`, `js/product.js`, `js/motion.js`, `js/navigation.js`, dan `js/landing.js` tidak diubah.
- Format angka yang ditampilkan di kolom input adalah format Indonesia: titik untuk ribuan dan koma untuk desimal. Contoh tampilan: `1500000` menjadi `1.500.000`; nilai mentah `1500.5` menjadi `1.500,5`; `0` tetap `0`; `0.5` menjadi `0,5`; `1500000000` menjadi `1.500.000.000`.
- Kolom yang wajib mengikuti format ini:
  | Bagian | Kolom | Role atau ID | Desimal | `inputmode` |
  |---|---|---|---|---|
  | Produk | Harga jual (Rp) | `#product-price` / `sellingPrice` | Boleh | `decimal` |
  | Bahan baku | Qty | `quantity` | Boleh | `decimal` |
  | Bahan baku | Harga satuan (Rp) | `rate` | Boleh | `decimal` |
  | BTKL | Jumlah pekerja | `workers` | Boleh | `decimal` |
  | BTKL | Tarif per jam (Rp) | `hourlyRate` | Boleh | `decimal` |
  | BTKL | Durasi alokasi (jam) | `duration` | Boleh | `decimal` |
  | BOP | Total biaya periode (Rp) | `periodCost` | Boleh | `decimal` |
  | BOP | Jumlah dasar periode | `periodQuantity` | Boleh | `decimal` |
  | BOP | Jumlah dasar sesi | `sessionQuantity` | Boleh | `decimal` |
  | BOP | Nominal langsung (Rp) | `directAmount` | Boleh | `decimal` |
  | Produksi | Jumlah unit yang diproduksi | `#production-quantity` / `productionQuantity` | Tidak; bilangan bulat | `numeric` |
  | Simulasi | Target margin (%) | `#target-margin` | Boleh | `decimal` |
- Qty bahan boleh berupa pecahan positif. Jumlah produksi tetap harus bilangan bulat lebih dari 0. Aturan validasi besaran, tanda negatif, dan nilai kosong yang sudah ada tidak berubah; hanya cara membaca notasi Indonesia yang ditambahkan sebelum validasi lama dijalankan.
- Periode (`#business-period`, `type="month"`), nama UMKM, lokasi, nama produk, satuan, nama bahan atau biaya, keterangan, kategori, mode, dan dasar alokasi tidak diformat dan tidak diubah.
- Semua kolom pada tabel di atas memakai `type="text"`, atribut `data-number-input`, dan `inputmode` sesuai tabel. Tidak boleh ada `type="number"` pada form kalkulator. Atribut `data-number-input` juga menjadi selector CSS perataan kanan dan tabular numbers untuk kolom angka, menggantikan selector `input[type="number"]` pada F12.

### 11.2 Modul murni, format, dan tata bahasa parse
- `js/number-format.js` tidak boleh mengimpor DOM, `window`, `document`, storage, atau `calc.js`. Seluruh fungsi di dalamnya deterministik dan hanya mengolah string atau angka.
- Ekspor wajib:
  - `formatNumberDisplay(value)`: mengubah angka hingga atau string mentah ASCII (`""`, `"1500"`, `"1500.5"`, atau `"1500."` untuk koma belum lengkap) menjadi teks tampilan Indonesia. String atau angka kosong, `null`, `undefined`, nilai tak hingga, dan string yang bukan bentuk mentah ASCII menghasilkan string kosong; fungsi tidak pernah mengembalikan `NaN` atau `Infinity`. Nol depan berlebih dihapus.
  - `parseNumberInput(text, { allowDecimal = true } = {})`: mengembalikan objek dengan `status` salah satu dari `"empty"`, `"incomplete"`, `"valid"`, atau `"invalid"`; `value` berupa `Number` hingga untuk status `valid` atau `null` untuk status lain; `raw` berupa string desimal ASCII tanpa pengelompokan dan tanpa nol depan berlebih untuk status `valid` (`"1500000"`, `"1500.5"`, `"0.5"`) atau `incomplete` (`"1500."`), string kosong untuk `empty`, atau `null` untuk `invalid`; serta `code` untuk status `invalid` (`"format"`, `"decimal_not_allowed"`, atau `"not_finite"`) dan `null` untuk status lain.
  - `applyNumberInputEdit({ previousValue, nextValue, selectionStart, selectionEnd, inputType = "", allowDecimal = true })`: menghitung hasil edit satu kolom dan mengembalikan `{ value, selectionStart, selectionEnd, status, raw, error }`. Fungsi tidak membaca DOM; `inputType` berasal dari `InputEvent` pemanggil dan dipakai untuk membedakan hapus mundur dan hapus maju. Saat edit berhasil, `value` adalah teks tampilan, `selectionStart` dan `selectionEnd` adalah posisi kursor baru pada `value`, `raw` mengikuti aturan `parseNumberInput`, dan `error` bernilai `null`. Saat edit ditolak, `value` adalah teks tampilan sebelumnya, rentang seleksi dikembalikan ke posisi sebelum edit yang direkonstruksi dari selisih `previousValue` dan `nextValue`, `raw` mengikuti `parseNumberInput` atas nilai sebelumnya, `status` sesuai nilai sebelumnya, dan `error` berisi kode alasan.
- Tata bahasa `parseNumberInput` dan edit:
  1. Spasi di awal dan akhir diabaikan. Prefiks mata uang `Rp` (tidak peka huruf besar-kecil) boleh diikuti spasi dan diabaikan, misalnya `Rp 1.500.000` atau `Rp1.500.000`.
  2. Teks kosong atau hanya spasi berstatus `empty`, bukan angka nol. Teks yang hanya berisi prefiks `Rp` tanpa angka berstatus `invalid`.
  3. Bentuk valid adalah bilangan tanpa pengelompokan `^\d+(,\d+)?$` atau bilangan berkelompok benar `^\d{1,3}(\.\d{3})+(,\d+)?$`. Contoh valid: `1500`, `1500,5`, `1.500`, `1.500,5`, `0`, `0,5`, `1.500.000.000`.
  4. Koma adalah pemisah desimal Indonesia. Karena itu `1,500` berarti 1,5 dan bukan 1500; titik adalah pemisah ribuan sehingga `1.500` berarti 1500. Bentuk yang tidak mengikuti aturan ini ditolak, bukan ditebak.
  5. Bentuk tidak valid: lebih dari satu koma, titik setelah koma, pengelompokan titik yang salah (misalnya `1.5`, `12.34.567`, `1.5000`), huruf atau simbol selain prefiks `Rp`, tanda negatif, atau campuran yang meragukan seperti `1,500.00`. Semua bentuk itu berstatus `invalid` dengan `code: "format"`.
  6. Saat `allowDecimal` bernilai `false`, setiap koma atau digit pecahan berstatus `invalid` dengan `code: "decimal_not_allowed"`.
  7. Koma di akhir tanpa digit pecahan (misalnya `1.500,`) adalah keadaan edit belum lengkap: tampil `1.500,` dan berstatus `incomplete`, nilai tidak dihitung sampai digit pecahan diisi atau koma dihapus.
  8. Nol di depan pada bagian bulat dinormalisasi menjadi satu nol atau dihapus: `0005` menjadi `5`, `00` menjadi `0`, sedangkan `0,5` tetap `0,5`. Nol di belakang koma dipertahankan agar ketikan tidak meloncat: `1.500,50` memiliki `raw` `"1500.50"` dan tampilan `1.500,50`. Nilai yang melebihi batas hingga JavaScript berstatus `invalid` dengan `code: "not_finite"`.
  9. `raw` adalah representasi desimal ASCII polos tanpa titik ribuan dan memakai titik sebagai pemisah desimal; untuk status `valid`, `value` sama dengan `Number(raw)`. Nilai asli model dan riwayat tetap berupa angka atau string mentah tersebut, bukan teks tampilan.

### 11.3 Integrasi input, tampilan, dan galat
- Setiap kolom angka memanggil `applyNumberInputEdit` pada peristiwa `input`, lalu menulis `value` dan memulihkan kursor dengan `setSelectionRange`. Setelah itu baru ringkasan, struk, dan validasi diperbarui. Atribut `min`, `max`, dan `step` khusus input angka dihapus dari kolom teks; batas nilai tetap divalidasi oleh kode yang sudah ada.
- Semua jalur pemuatan data menampilkan angka melalui `formatNumberDisplay`: nilai awal HTML, ganti produk, muat riwayat, impor JSON, isi data demo, dan pulihkan draft. Contoh nilai awal HTML harga jual ditulis `value="20.000"`, sedangkan model produk tetap memakai `price: 20000`. `editedProducts` dan data draft tetap menyimpan nilai mentah, bukan teks tampilan.
- Perhitungan hanya memakai `raw` atau `value` hasil parse, bukan teks tampilan. `currentCostData.entries`, `productPrice`, `productionQuantity`, `targetMargin`, dan data yang dikirim ke fungsi `js/calc.js` harus berupa angka mentah atau string desimal ASCII polos. Nilai yang ditampilkan dengan titik ribuan tidak boleh langsung diberikan ke `Number(...)` atau fungsi hitung.
- Saat pengguna menempel atau mengetik format tidak valid, edit ditolak: teks dan kursor sebelumnya dipertahankan, kolom ditandai `aria-invalid="true"`, dan pesan tampil di area galat kolom atau baris. Kode `format` memakai pesan `Format angka tidak dikenali. Gunakan titik untuk ribuan dan koma untuk desimal, misalnya 1.500,5.`; kode `decimal_not_allowed` memakai pesan bilangan bulat yang sudah ada untuk jumlah produksi; kode `not_finite` memakai pesan angka terlalu besar untuk dihitung. Pesan hilang setelah edit valid. Untuk baris biaya, pesan memakai area `role="alert"` baris yang sudah ada; harga jual memakai area galat baru `#product-price-error` dengan `role="alert"` yang dihubungkan lewat `aria-describedby`; jumlah produksi memakai `#production-error`; target margin memakai `#simulation-error`.
- Kolom kosong tetap kosong dan tidak otomatis menjadi `0`. Baris biaya yang seluruh isiannya kosong tetap dianggap baris kosong seperti perilaku sebelumnya.
- Draft di `sessionStorage` tetap memakai `draftVersion: 1` dan menyimpan teks mentah ASCII tanpa titik ribuan dari `raw` hasil parse (misalnya `"1500000"`, `"1500.5"`, atau `"1500."` untuk koma belum lengkap), atau string kosong untuk kolom kosong. Draft lama yang berisi `"20000"` tetap dapat dimuat tanpa migrasi, lalu ditampilkan sebagai `20.000`. Model data, riwayat `localStorage`, JSON, dan CSV tidak berubah dan tetap memakai angka mentah.

### 11.4 Perilaku kursor dan penghapusan
- Posisi kursor dihitung dari jumlah karakter bermakna sebelum kursor, yaitu digit dan koma desimal; titik ribuan tidak dihitung. Dengan begitu titik yang disisipkan otomatis tidak menggeser kursor ke akhir.
- Titik ribuan yang sudah ada adalah hasil format otomatis, bukan masukan manual. `applyNumberInputEdit` merekonstruksi karakter bermakna dari `previousValue` dan perubahan pada `nextValue` lebih dahulu, lalu memformat ulang. Karena itu digit yang disisipkan di ujung atau tengah kelompok tidak ditolak hanya karena `nextValue` sementara tidak berkelompok benar, misalnya `1.500` ditambah `0` di akhir menjadi `15.000`.
- Penyisipan digit di tengah mempertahankan digit di kiri dan kanan kursor lalu mengelompokkan ulang bilangan; kursor berada tepat setelah digit yang baru disisipkan.
- Mengetik titik ribuan manual ditolak dengan pesan format karena pengelompokan dilakukan otomatis; titik tidak boleh diabaikan diam-diam sehingga mengubah nilai. Mengetik koma diterima satu kali bila desimal diizinkan; koma kedua ditolak dengan pesan format. Huruf atau simbol yang tidak sah ditolak.
- Menghapus satu digit biasa atau rentang yang memuat digit menghapus digit tersebut dan mengelompokkan ulang sisanya. Kursor berada setelah karakter bermakna terakhir sebelum posisi hapus.
- Menghapus titik ribuan dengan Backspace atau Delete tidak boleh sekadar memunculkan titik kembali. Jika Backspace tepat setelah titik, digit terdekat di sebelah kiri titik ikut dihapus. Jika Delete tepat sebelum titik, digit terdekat di sebelah kanan titik ikut dihapus.
- Untuk koma desimal yang masih memiliki digit pecahan: Backspace tepat setelah koma mempertahankan koma dan menghapus digit terakhir bagian bulat sebelum koma; Delete tepat sebelum koma mempertahankan koma dan menghapus digit pertama bagian pecahan. Jika koma tidak diikuti digit pecahan, Backspace menghapus koma tanpa menghapus angka.
- Tempelan valid seperti `Rp 1.500.000` atau `1.500.000,50` pada kolom kosong atau saat seluruh isi dipilih diterima, diformat, dan kursor berada setelah hasil tempelan. Prefiks `Rp` tidak ditampilkan ulang di kolom. Tempelan valid tanpa prefiks pada posisi kursor disisipkan dan diformat dengan kursor setelah digit yang ditempel. Tempelan tidak valid seperti `1,500.00` ditolak utuh tanpa mengubah nilai sebelumnya; prefiks `Rp` yang disisipkan di tengah angka yang sudah ada juga ditolak.
- Contoh wajib:
  | Awal | Aksi | Hasil | Kursor |
  |---|---|---|---|
  | `1.500` | ketik `0` di akhir | `15.000` | 6 |
  | `1.500` | sisipkan `2` setelah `1` | `12.500` | 2 |
  | `1.500` | Backspace tepat setelah titik | `500` | 0 |
  | `10.000` | Backspace tepat setelah titik | `1.000` | 1 |
  | `1.500` | Delete tepat sebelum titik | `100` | 1 |
  | `1.500` | Backspace digit terakhir | `150` | 3 |
  | `1.500,5` | Backspace tepat setelah koma | `150,5` | 3 |
  | `1.500,` | Backspace tepat setelah koma | `1.500` | 5 |

### 11.5 Dampak ke data lama, rumus, dan fungsi
- Rumus: `js/calc.js`, rumus bagian 3, aturan akuntansi bagian 4, dan kasus uji bagian 6 tidak berubah. Semua kasus uji SPEC bagian 6 dan angka wajib data demo bagian 9.4 harus tetap lulus persis.
- Data: `schemaVersion: 1`, kunci `puskot.hpp.v1`, `puskot.hpp.seeded.v1`, `puskot.hpp.draft.v1`, bentuk riwayat, dan empat data contoh Desember 2026 tidak berubah. Data lama tidak perlu migrasi.
- Penyimpanan dan ekspor: riwayat `localStorage` menyimpan angka mentah; ekspor JSON tetap berisi angka JSON; ekspor CSV tetap berisi angka tanpa titik ribuan. Draft `sessionStorage` tetap versi 1 dengan teks mentah tanpa pengelompokan. Mengimpor JSON atau memuat riwayat lama hanya memformat tampilan input.
- Fungsi: tombol `Isi Data Demo`, simpan, filter laporan, cetak A4, impor JSON, navigasi, dan seluruh perilaku F1-F12 tidak berubah. Data demo yang tampil di form memakai pemisah ribuan, tetapi hasil hitung dan riwayat yang tersimpan sama persis.
- Berkas yang diubah saat implementasi: `js/number-format.js` (baru), `js/ui.js`, `kalkulator.html`, `css/style.css`, `test/number-format.test.js` (baru), `test/redesign-layout.test.js`, `package.json`, serta dokumen dan milestone.

### 11.6 Uji otomatis dan verifikasi
- Tambah `test/number-format.test.js` dan daftarkan pada skrip `test` di `package.json`. Tes murni minimal mencakup:
  - format tampilan dan parse untuk `0`, `0,5`, `1500,5`, `1500000`, `1.500.000.000`, nilai kosong yang tetap kosong, string tak terhingga, dan string bukan angka;
  - tempelan `Rp 1.500.000`, `Rp1.500.000`, spasi luar, dan `1.500.000,50`;
  - penolakan `1,500.00`, `1.5`, `12.34.567`, lebih dari satu koma, huruf, negatif, nilai tak hingga, dan koma saat `allowDecimal: false`;
  - status `incomplete` untuk `1.500,` dengan `raw` `"1500."`, normalisasi nol di depan, serta nol di belakang koma yang dipertahankan;
  - semua baris contoh kursor dan penghapusan pada bagian 11.4, termasuk Backspace dan Delete di sekitar titik serta koma, penyisipan tengah, penolakan titik manual, dan tempelan yang ditolak tanpa mengubah nilai sebelumnya.
- Perbarui `test/redesign-layout.test.js`: semua kolom angka statis pada `kalkulator.html` dan kolom angka dinamis pada `js/ui.js` bertipe `text` dengan `data-number-input` dan `inputmode` yang benar, tidak ada `type="number"` pada form, harga jual awal tampil `20.000`, dan CSS perataan kanan memakai selector `[data-number-input]`. Tes lama tidak boleh dilemahkan atau dihapus.
- `npm test` dan `npm run build` wajib lulus. Verifikasi browser минима mencakup:
  - mengetik dan menempel pada harga jual, qty bahan, harga satuan, tarif, biaya BOP, target margin, dan jumlah produksi; memastikan angka tampil berformat dan hasil sama dengan angka mentah;
  - qty bahan desimal diterima, jumlah produksi pecahan ditolak, kolom kosong tetap kosong;
  - kursor dan penghapusan di tengah serta di sekitar titik ribuan pada 360, 768, 1024, dan 1280 px;
  - pesan penolakan untuk tempelan `1,500.00`;
  - riwayat `localStorage` Desember 2026, ekspor JSON/CSV, impor JSON, draft, dan data demo tetap memakai angka mentah dan menghasilkan angka yang sama;
  - properti `inputMode` kolom angka bernilai `numeric` atau `decimal`.
