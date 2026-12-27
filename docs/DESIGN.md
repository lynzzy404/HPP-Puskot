# DESIGN: Arah Visual dan Interaksi

> Pintu masuk: [INDEX.md](INDEX.md). Baca hanya bagian yang dirujuk. Isi: tampilan dan gerak.
> Terkait: kebutuhan di [PRD.md](PRD.md) bagian 5.

## 1. Konsep
"Buku kas kedai": tegas, padat informasi, mudah dibaca di balik meja kasir. Satu elemen yang menonjol adalah struk HPP yang terisi seiring pengguna mengetik.

## 2. Warna
| Token | Nilai | Peran |
|---|---|---|
| tinta | #17211D | Teks utama |
| kertas | #F6F7F4 | Latar |
| sungai | #0F5C4E | Aksi utama |
| aren | #8A4B14 | Komponen bahan baku |
| sasirangan | #F2B705 | Sorotan hasil, tidak untuk teks di latar terang |
| bahaya | #B3261E | Galat dan rugi |

## 3. Tipografi
- Judul: Bricolage Grotesque 700.
- Isi dan angka: Public Sans 400/600 dengan `tabular-nums`.
- Skala: 14, 16, 20, 28, 44 px. Label memakai huruf kalimat, bukan kapital semua.

## 4. Tata letak
```
Desktop (>= 1024 px)                 Ponsel (< 1024 px)
+----------+----------------------+  +----------------------+
| Navigasi | Panel aktif          |  | Panel aktif          |
| samping  | input / hasil /      |  |                      |
|          | laporan              |  |                      |
|          | Struk HPP di hasil   |  +----------------------+
|          |                      |  | Bottom bar           |
+----------+----------------------+  +----------------------+
```
Landing berada di `index.html` dan terpisah dari ruang kerja `kalkulator.html`. Tampilkan foto Kopsu Aren, judul, CTA "Hitung HPP", lalu empat menu sebagai papan harga yang mudah dipindai; landing tidak menampilkan navigasi F10. Kartu menu dapat membuka kalkulator dengan produk terkait. Pada desktop normal, isi kartu memenuhi kartu dan tidak ada ruang kosong. Saat hover atau fokus keyboard, kartu memanjang ke bawah 3.5rem dan tulisan "Hitung HPP menu ini" muncul, sedangkan kartu lain serta konten di bawahnya tidak berubah ukuran atau posisi. Pada layar sentuh ajakan selalu terlihat.

Alur kalkulator: Usaha dan produk, Bahan baku, BTKL, BOP, Produksi, Hasil, Laporan. Pengguna boleh melompat antarlangkah.

Notifikasi pop up data demo tampil sebagai toast ringan berwarna token kertas dan sungai, di bagian atas viewport pada ponsel dan kanan atas pada desktop, tanpa menutupi pemilih produk, tombol utama, atau bottom bar. Teksnya persis `Data Demo Menu {menu} berhasil dimuat`, tanpa emoji dan tidak tercetak.

Navigasi hanya ada di kalkulator. Desktop memiliki sidebar kiri berisi Beranda, Usaha & Produk, Bahan Baku, BTKL, BOP, Produksi, Hasil HPP, dan Laporan. Pada ponsel, bottom bar memuat Beranda, Input, Hasil, dan Laporan; Input membuka tab Usaha, Bahan, BTKL, BOP, dan Produksi. Beranda kembali ke landing. Panel yang tidak aktif disembunyikan tanpa membuang isinya, dan draft tetap ada saat berpindah halaman. Keadaan aktif memakai warna sekaligus penanda bentuk. Konten menyediakan ruang untuk bottom bar dan safe area; saat keyboard terbuka navigasi mengikuti visual viewport. Navigasi tidak dicetak.

Pada lebar 360 px, utamakan hierarki judul, keterbacaan angka, dan alur utama; kartu menu tetap mudah dipindai tanpa menyebabkan layout bergeser saat hover atau fokus.
Gunakan foto dan informasi menu nyata dengan hierarki papan harga, bukan grid kartu seragam; hindari gradasi dekoratif, emoji, dan teks pengisi.

## 5. Gerak
| Alat | Dipakai untuk | Batasan |
|---|---|---|
| Lenis | Smooth scroll landing | Mati saat reduced motion; tidak mengendalikan navigasi antarhalaman |
| GSAP + ScrollTrigger | Entrance hero dan kartu menu | `revert()` saat keluar halaman; tidak menghambat pengisian formulir |
| Motion dan transisi CSS | Tab navigasi dan umpan balik menu | 150–250 ms; kartu desktop memanjang ke bawah hingga 3.5rem tanpa menggeser kartu lain atau konten; pemanjangan dan transisi mati saat `prefers-reduced-motion` |
| Motion dan transisi CSS | Notifikasi pop up data demo | Masuk dan keluar 150–250 ms dengan geser halus dan fade, tampil sekitar 4 detik, tidak memindahkan fokus; animasi mati saat `prefers-reduced-motion: reduce` |

Fokus keyboard menampilkan umpan balik kartu yang sama dengan hover. Pada layar sentuh, teks ajakan tidak bergantung pada hover. Tidak ada animasi yang menunda pengisian formulir.

## 6. Foto produk
Hanya foto asli milik usaha. Rasio 4:5 (hero) dan 1:1 (daftar, laporan), `object-fit: cover`, lazy-load kecuali foto hero. Jika gagal dimuat, tampilkan blok warna berisi nama produk.
Foto produk bisa dilihat dari `assets/img/menu`

## 7. Bahasa antarmuka
Bahasa Indonesia sederhana. Contoh galat: "Jumlah produksi harus lebih dari 0. Isi banyaknya cup yang dibuat."

## 8. Yang dihindari
Gradasi ungu-biru, kartu seragam berderet, label hiasan, emoji, foto stok, dan teks promosi kosong.
