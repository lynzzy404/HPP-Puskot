# PRD: Kalkulator HPP KOPI.PUSKOT

> Pintu masuk: [INDEX.md](INDEX.md). Baca hanya bagian yang dirujuk. Isi: apa yang dibangun (ID F1-F13).
> Terkait: rumus di [SPEC.md](SPEC.md), tampilan di [DESIGN.md](DESIGN.md).

## 1. Latar belakang
Kopi Pusat Kota (Puskot) merupakan salah satu usaha mikro, kecil, dan menengah (UMKM) yang bergerak di bidang kuliner (food & beverage), khususnya kedai kopi (coffee shop) yang berlokasi di kawasan strategis Gatot Subroto VI, Jl. Ketumbar No. 9, Kel. Kuripan, Kec. Banjarmasin Timur, Kota Banjarmasin.
Untuk mendukung kenyamanan pengunjung yang ingin mengerjakan tugas (work from cafe) maupun bersantai bersama kelompok, Kopi Pusat Kota beroperasi setiap hari mulai pagi hingga tengah malam (pukul 08.00–00.00 WITA pada Senin–Sabtu, dan 10.00–00.00 WITA pada Minggu). Seiring meningkatnya variasi menu minuman dan makanan yang diproduksi setiap harinya, pencatatan serta perhitungan Harga Pokok Produksi (HPP) yang akurat menjadi krusial agar manajemen usaha dapat mengendalikan biaya bahan baku, tenaga kerja, dan overhead, sekaligus memastikan harga jual yang ramah di kantong tetap menghasilkan margin laba yang sehat.

## 2. Tujuan dan ukuran keberhasilan
- Pemilik dapat menghitung HPP satu produk dalam 10 menit tanpa latihan.
- Hasil hitung sama persis dengan kasus uji di SPEC.md.
- Laporan dapat dicetak ke PDF dan diekspor ke CSV/JSON.

## 3. Pengguna
Pemilik atau pengelola usaha, bukan akuntan, lebih sering memakai ponsel.

## 4. Menu awal (harga dapat diubah)
| Produk | Kategori | Harga jual | Satuan |
|---|---|---|---|
| Kopsu Aren | Kopi susu | Rp20.000 | Cup |
| Americano Ice | Kopi hitam | Rp20.000 | Cup |
| Red Velvet Milkshake | Non-kopi | Rp15.000 | Cup |
| Rice Bowl Chicken Cheese | Makanan | Rp22.000 | Bowl |

## 5. Kebutuhan fungsional
| ID | Modul | Kriteria terima |
|---|---|---|
| F1 | Landing page | `index.html` adalah halaman pengenalan terpisah dari `kalkulator.html`. Tombol "Hitung HPP" membuka `kalkulator.html`. Kartu empat menu dapat dipilih untuk membuka kalkulator dengan produk terkait; hover dan fokus menampilkan ajakan, sedangkan layar sentuh selalu menampilkannya. Jika pilihan akan mengganti draft produk lain yang belum disimpan, minta konfirmasi terlebih dahulu |
| F2 | Identitas usaha dan produk | Nama UMKM, lokasi, periode, nama produk, satuan, foto |
| F3 | Bahan baku | Baris dinamis: nama, qty, satuan, harga satuan, subtotal |
| F4 | BTKL | Tenaga kerja, shift atau jam, tarif, subtotal |
| F5 | BOP | Listrik, air/gas, kemasan, penyusutan alat, subtotal |
| F6 | Jumlah produksi | Wajib bilangan bulat lebih dari 0 |
| F7 | Total biaya produksi | BBB + BTKL + BOP beserta persentase komposisi |
| F8 | HPP per unit | HPP per unit, margin, dan simulasi harga jual |
| F9 | Laporan | Ringkasan cetak/PDF, riwayat tersimpan, ekspor CSV/JSON |
| F10 | Navigasi utama | Sidebar mulai 1024 px dan bottom bar beserta tab Input di bawah 1024 px hanya tampil di `kalkulator.html`. Menu Beranda membuka `index.html`. Draft tetap tersedia saat berpindah halaman atau panel; navigasi aksesibel, aman dari safe area/keyboard, memakai Motion, dan tidak tercetak |
| F11 | Data demo per menu | Tombol "Isi Data Demo" terlihat di halaman kalkulator. Satu klik mengisi form dengan data demo simulasi Januari 2027 untuk produk yang sedang dipilih pada pemilih produk saja, tidak pernah empat menu sekaligus, lalu hasil langsung terhitung persis sesuai SPEC bagian 9. Tombol tidak menghapus, menimpa, atau menggandakan riwayat maupun data contoh Desember 2026; penyimpanan tetap lewat tombol Simpan yang ada. Klik saat form berisi isian pengguna yang belum disimpan meminta konfirmasi; form kosong atau baru diisi data demo langsung diganti. Setelah terisi, semua field tetap dapat diedit manual, hasil mengikuti editan, dan label "Data biaya: simulasi/estimasi" tetap tampil. Setelah data demo berhasil dimuat, tampilkan notifikasi pop up beranimasi dengan teks persis `Data Demo Menu {menu} berhasil dimuat` sesuai SPEC bagian 9 dan DESIGN bagian 4-5 |
| F12 | Identitas navigasi dan tipografi | Sidebar kalkulator pada layar lebar menjadi icon rail ramping berikon SVG tanpa emoji dengan logo KOPI.PUSKOT dari `assets/img/logo-puskot-transparan.png` di bagian atas; setiap ikon memiliki label mikro kecil yang selalu terlihat di bawahnya, tooltip tetap tampil saat hover dan fokus, dan nama lengkap tetap tersedia bagi screen reader melalui `aria-label`; item aktif terlihat jelas, serta transisi hover/aktif memakai Motion yang sudah ada dan menghormati `prefers-reduced-motion`. Navigasi bawah di layar kecil tetap berfungsi. Header landing dan kalkulator diganti navbar floating pill berisi logo KOPI.PUSKOT, tautan navigasi utama, dan tombol aksi utama; navbar tidak menutupi konten, tetap terbaca di atas latar apa pun, tidak terpotong pada lebar 360 px, dan tidak ikut tercetak. Foto Kopsu Aren di hero landing memakai ukuran dan rasio yang sesuai dengan foto sumber 1:1 sehingga tampil utuh dan proporsional. Semua font memakai Geist yang dibundel lokal tanpa CDN, angka tabel/form/laporan rata kanan dengan tabular numbers, sedangkan logo, warna, dan foto menu tidak diubah. Tidak ada perubahan pada model data, rumus, riwayat, data contoh, ekspor, laporan, atau cetak sesuai SPEC bagian 10 dan DESIGN bagian 3-6 |
| F13 | Pemisah ribuan otomatis | Kolom angka pada form kalkulator menampilkan format Indonesia dengan titik untuk ribuan dan koma untuk desimal saat pengguna mengetik, menempel, atau memuat data: `1500000` tampil `1.500.000` dan `1500,5` tampil `1.500,5`. Ketentuan berlaku untuk harga jual, qty bahan, harga satuan, jumlah pekerja, tarif per jam, durasi alokasi, biaya BOP, jumlah dasar alokasi, target margin, dan jumlah produksi; qty bahan boleh desimal, sedangkan jumlah produksi tetap bilangan bulat lebih dari 0. Periode, tahun, teks, dan kolom bukan angka tidak diformat. Kursor tetap di posisi yang benar saat mengetik, menghapus, atau menyisipkan angka di tengah; menghapus di sebelah titik ribuan menghapus angka, bukan hanya titiknya. Tempelan seperti `Rp 1.500.000` terbaca 1500000, sedangkan format meragukan seperti `1,500.00` ditolak dengan pesan dan tidak ditebak. Kolom kosong tetap kosong, kolom angka memakai `type="text"` dengan `inputmode` angka, dan perhitungan, localStorage, draft, serta ekspor JSON/CSV tetap memakai angka mentah. Fungsi format dan parse murni berada di satu berkas dan diuji, termasuk 0, desimal, tempelan, kursor, dan angka miliaran, sesuai SPEC bagian 11 dan DESIGN bagian 3, 7 |

## 6. Kebutuhan nonfungsional
- Dapat dipakai pada lebar layar 360 px.
- Data tersimpan di perangkat pengguna, tanpa akun dan tanpa server.
- Kontras teks minimal WCAG AA, dapat dioperasikan dengan keyboard.
- Menghormati `prefers-reduced-motion`.
- Font, ikon, dan aset dibundel lokal agar aplikasi tetap tampil utuh tanpa internet.

## 7. Di luar cakupan versi 1
Stok, kasir, pajak, multi-cabang, sinkronisasi awan, dan persediaan barang dalam proses.

## 8. Asumsi dan hal yang perlu dikonfirmasi
- Foto produk asli bisa dilihat di `assets/img `, yang mencakup foto logo profil perusahaan serta foto menu.
- Angka resep dan biaya di SPEC.md adalah data usaha.
- Data demo simulasi Januari 2027 di SPEC.md bagian 9 adalah simulasi/estimasi harga bahan naik, bukan data aktual dan bukan pengganti data contoh Desember 2026.
- Periode hitung default adalah bulanan.
