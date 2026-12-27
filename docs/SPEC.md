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
| Qty kosong, 0, negatif, atau pecahan | HPP tidak dihitung, tampilkan notifikasi cara memperbaiki |
| Biaya negatif atau bukan angka | Tolak pada baris tersebut |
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
