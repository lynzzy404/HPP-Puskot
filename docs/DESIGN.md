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
- Seluruh antarmuka memakai Geist Sans yang dibundel lokal dari paket `geist`, tanpa CDN. Judul memakai bobot 700, isi 400/600.
- Angka pada form, tabel, struk, dan laporan rata kanan dengan `font-variant-numeric: tabular-nums` dan `font-feature-settings: "tnum" 1`.
- Saat diketik, ditempel, atau dimuat, angka pada kolom input memakai format Indonesia: titik untuk ribuan dan koma untuk desimal (misalnya `1.500.000` dan `1.500,5`), rata kanan, tanpa menggeser kursor ke akhir. Kolom kosong tetap kosong. Kolom angka memakai `type="text"` dan `inputmode="numeric"` atau `"decimal"` agar ponsel menampilkan keyboard angka.
- Fallback sistem: "Segoe UI", system-ui, -apple-system, Arial, sans-serif.
- Skala: 14, 16, 20, 28, 44 px. Label memakai huruf kalimat, bukan kapital semua.

## 4. Tata letak
```
Desktop (>= 1024 px)                        Ponsel (< 1024 px)
+----+  ( logo  Beranda  Menu  [Aksi] )      +----------------------+
|rail|  +-------------------------------+    | ( logo  tautan  aksi )|
|    |  | Panel aktif                   |    | Panel aktif          |
|    |  | input / hasil / laporan       |    |                      |
|    |  | Struk HPP di hasil            |    +----------------------+
|    |  +-------------------------------+    | Bottom bar           |
+----+                                       +----------------------+
```
Landing berada di `index.html` dan terpisah dari ruang kerja `kalkulator.html`. Header landing dan kalkulator berupa navbar floating pill dengan latar pekat, sudut pill penuh, jarak dari tepi viewport, isi logo KOPI.PUSKOT, tautan Beranda dan Menu, serta tombol aksi utama: "Hitung HPP" di landing dan "Lihat Hasil" di kalkulator. Navbar menempati ruang aman di atas konten dan tetap memiliki jarak saat menempel di atas layar; konten serta target anchor tidak tertutup. Ikon dan teks navbar tidak boleh bertumpuk atau terpotong pada lebar 360 px; logo tetap tampil dan wordmark boleh disembunyikan di layar sangat sempit. Navbar landing menggantikan header lama, sehingga judul hero landing menjadi satu-satunya `h1`.

Landing menampilkan foto Kopsu Aren, judul, CTA "Hitung HPP", lalu empat menu sebagai papan harga yang mudah dipindai; landing tidak menampilkan icon rail maupun bottom bar kalkulator. Foto Kopsu Aren di hero memakai bingkai persegi 1:1 sesuai foto sumber, lebar maksimum 30rem dan rata kanan di desktop, lalu maksimum 28rem dan rata tengah di layar sempit, sehingga gelas dan bayangannya tampil utuh tanpa crop paksa. Kartu menu dapat membuka kalkulator dengan produk terkait. Pada desktop normal, isi kartu memenuhi kartu dan tidak ada ruang kosong. Saat hover atau fokus keyboard, kartu memanjang ke bawah 3.5rem dan tulisan "Hitung HPP menu ini" muncul, sedangkan kartu lain serta konten di bawahnya tidak berubah ukuran atau posisi. Pada layar sentuh ajakan selalu terlihat.

Alur kalkulator: Usaha dan produk, Bahan baku, BTKL, BOP, Produksi, Hasil, Laporan. Pengguna boleh melompat antarlangkah.

Notifikasi pop up data demo tampil sebagai toast ringan berwarna token kertas dan sungai, di bawah navbar pada ponsel dan kanan atas pada desktop, tanpa menutupi navbar, pemilih produk, tombol utama, atau bottom bar. Teksnya persis `Data Demo Menu {menu} berhasil dimuat`, tanpa emoji dan tidak tercetak.

Navigasi bagian kalkulator hanya ada di `kalkulator.html`. Desktop memiliki icon rail kiri ramping selebar 4.5rem berisi logo dan ikon garis SVG untuk Beranda, Usaha & Produk, Bahan Baku, BTKL, BOP, Produksi, Hasil HPP, dan Laporan. Di bawah setiap ikon selalu tampil label mikro kecil (sekitar 0.625rem, rata tengah, maksimal dua baris) agar navigasi langsung terbaca tanpa hover saat presentasi. Nama lengkap tetap muncul sebagai tooltip di kanan ikon saat hover atau fokus keyboard dan tersedia bagi screen reader lewat `aria-label`. Item aktif ditandai warna sungai, latar lembut, dan batang penanda bentuk di tepi rail. Tooltip tidak terpotong, tidak menangkap pointer, dan tidak menjadi satu-satunya penanda aktif. Pada ponsel, bottom bar tetap memuat Beranda, Input, Hasil, dan Laporan; Input membuka tab Usaha, Bahan, BTKL, BOP, dan Produksi. Beranda kembali ke landing. Panel yang tidak aktif disembunyikan tanpa membuang isinya, dan draft tetap ada saat berpindah halaman. Konten menyediakan ruang untuk navbar dan bottom bar beserta safe area; saat keyboard terbuka navigasi mengikuti visual viewport. Navbar, icon rail, dan navigasi bawah tidak dicetak.

Pada lebar 360 px, utamakan hierarki judul, keterbacaan angka, dan alur utama; kartu menu tetap mudah dipindai tanpa menyebabkan layout bergeser saat hover atau fokus.
Gunakan foto dan informasi menu nyata dengan hierarki papan harga, bukan grid kartu seragam; hindari gradasi dekoratif, emoji, dan teks pengisi.

## 5. Gerak
| Alat | Dipakai untuk | Batasan |
|---|---|---|
| Lenis | Smooth scroll landing | Mati saat reduced motion; tidak mengendalikan navigasi antarhalaman |
| GSAP + ScrollTrigger | Entrance hero dan kartu menu | `revert()` saat keluar halaman; tidak menghambat pengisian formulir |
| Motion dan transisi CSS | Tab navigasi dan umpan balik menu | 150–250 ms; kartu desktop memanjang ke bawah hingga 3.5rem tanpa menggeser kartu lain atau konten; pemanjangan dan transisi mati saat `prefers-reduced-motion` |
| Motion dan transisi CSS | Icon rail | Indikator aktif bergeser dan ikon memberi umpan balik hover/fokus 150–220 ms memakai Motion yang sudah ada; tanpa pustaka animasi baru; animasi mati dan posisi langsung berpindah saat `prefers-reduced-motion: reduce` |
| Transisi CSS | Navbar floating pill | Fokus dan hover tautan/tombol 150–200 ms; tidak memakai animasi yang menunda input; mati saat `prefers-reduced-motion: reduce` |
| Motion dan transisi CSS | Notifikasi pop up data demo | Masuk dan keluar 150–250 ms dengan geser halus dan fade, tampil sekitar 4 detik, tidak memindahkan fokus; animasi mati saat `prefers-reduced-motion: reduce` |

Fokus keyboard menampilkan umpan balik kartu yang sama dengan hover. Pada layar sentuh, teks ajakan tidak bergantung pada hover. Tidak ada animasi yang menunda pengisian formulir.

## 6. Foto produk
Hanya foto asli milik usaha. Rasio 1:1 untuk hero landing, kartu menu, daftar, dan laporan; rasio 4:5 hanya untuk panel foto produk di kalkulator. `object-fit: cover`, lazy-load kecuali foto hero. Jika gagal dimuat, tampilkan blok warna berisi nama produk.
Foto produk bisa dilihat dari `assets/img/menu`

## 7. Bahasa antarmuka
Bahasa Indonesia sederhana. Contoh galat: "Jumlah produksi harus lebih dari 0. Isi banyaknya cup yang dibuat." Untuk format angka yang meragukan: "Format angka tidak dikenali. Gunakan titik untuk ribuan dan koma untuk desimal, misalnya 1.500,5."

## 8. Yang dihindari
Gradasi ungu-biru, glassmorphism atau latar navbar transparan yang mengaburkan konten, kartu seragam berderet, label hiasan, emoji, foto stok, dan teks promosi kosong. Logo tidak digambar ulang, diwarnai ulang, atau diregangkan; warna token dan foto menu tetap.
