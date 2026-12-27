# Prompt: Tombol Data Demo per Menu — HPP Kopi Puskot

Tempel seluruh isi blok prompt di bawah ini ke AI Agent. Data demo lengkap
keempat menu ada di dalam prompt-nya, jadi agent tidak perlu mengarang angka.

```text
Baca docs/INDEX.md dan ikuti tabel "Jika tugasnya bukan milestone".
Fitur: Tombol "Isi Data Demo" per menu pada halaman kalkulator
Masalah pengguna: Saat demo/simulasi di depan dosen, mengisi baris BBB, BTKL, dan BOP satu per satu itu lama dan rawan salah ketik. Pengguna butuh satu tombol yang langsung mengisi form kalkulator dengan skenario simulasi lengkap SESUAI MENU YANG SEDANG DIPILIH, bukan mengisi semua menu sekaligus dan bukan menimpa riwayat. Skenarionya simulasi Januari 2027 saat harga bahan naik, berbeda dari data contoh Desember 2026 yang sudah ada.
Kriteria terima:
1. Ada tombol "Isi Data Demo" yang terlihat jelas di halaman kalkulator. Satu klik mengisi seluruh form dengan data demo menu yang sedang dipilih pada pemilih produk. Bila pengguna mengganti menu lalu klik lagi, form terisi data demo menu tersebut. Tombol ini tidak pernah mengisi empat menu sekaligus.
2. Data demo per menu persis seperti daftar DATA DEMO di bawah, termasuk periode Januari 2027, jumlah produksi, dan harga jualnya.
3. Setelah tombol diklik, hasil langsung terhitung dan harus persis angka "Hasil wajib" menu tersebut.
4. Tombol hanya mengisi form. Ia TIDAK menghapus, menimpa, atau menggandakan riwayat dan data contoh Desember 2026. Menyimpan ke riwayat tetap lewat tombol Simpan yang sudah ada, dan hasil demo yang disimpan harus bisa diekspor CSV/JSON tanpa error.
5. Bila form berisi isian pengguna yang belum disimpan, klik tombol meminta konfirmasi dulu. Bila form kosong atau baru saja diisi data demo, langsung ganti tanpa konfirmasi.
6. Setelah terisi, semua field tetap bisa diedit manual dan hasil berubah mengikuti editan. Label "Data biaya: simulasi/estimasi" tetap tampil.
7. Tambahkan uji otomatis untuk keempat menu: isi data demo menghasilkan angka Hasil wajib, riwayat lama tidak berubah, dan data demo bisa disimpan lalu diekspor. npm test dan npm run build lolos.
Perbarui docs/PRD.md, docs/SPEC.md, dan docs/PLAN.md terlebih dahulu, sebutkan dampak ke data lama dan rumus, lalu tunggu persetujuan sebelum menulis kode.

DATA DEMO — SIMULASI JANUARI 2027 (harga bahan naik; data biaya simulasi/estimasi)

Menu 1: Kopsu Aren — 120 cup, harga jual Rp20.000
BBB (jumlah pakai total satu batch):
- Biji kopi (blend espresso) 2.160 gram x Rp200 = Rp432.000
- Susu UHT 14.400 ml x Rp22 = Rp316.800
- Gula aren cair 2.400 ml x Rp65 = Rp156.000
- Es kristal 12.000 gram x Rp2 = Rp24.000
Total BBB Rp928.800
BTKL: Barista, 2 pekerja, tarif Rp16.000/jam, durasi 2,5 jam, catatan "Tarif dari gaji simulasi Rp2.560.000/bulan / 160 jam" = Rp80.000
BOP:
- Cup, lid & sedotan (Bahan Penolong, langsung Rp156.000, keterangan "120 cup x Rp1.300")
- Listrik mesin espresso & grinder (Variabel, alokasi total periode 660.000, dasar "Total unit semua menu periode ini", dasar periode 3.000, dasar sesi 120) = Rp26.400
- Penyusutan mesin espresso & grinder (Tetap, alokasi 900.000/3.000/120) = Rp36.000
- Air & bahan pembersih (Variabel, alokasi 300.000/3.000/120) = Rp12.000
- Penyusutan peralatan pendukung (Tetap, alokasi 600.000/3.000/120) = Rp24.000
Total BOP Rp254.400
Hasil wajib: Total Biaya Produksi Rp1.263.200, HPP Rp10.526,67/cup, margin 47,37%, markup 89,99%.

Menu 2: Americano Ice — 120 cup, harga jual Rp20.000
BBB:
- Biji kopi (blend espresso) 2.040 gram x Rp200 = Rp408.000
- Air mineral 24.000 ml x Rp1,5 = Rp36.000
- Es kristal 12.000 gram x Rp2 = Rp24.000
Total BBB Rp468.000
BTKL: Barista, 2 pekerja, tarif Rp16.000/jam, durasi 1,75 jam, catatan konversi sama = Rp56.000
BOP: sama persis dengan Kopsu Aren (cup langsung Rp156.000 keterangan "120 cup x Rp1.300"; listrik alokasi 660.000/3.000/120 = Rp26.400; penyusutan mesin 900.000/3.000/120 = Rp36.000; air & pembersih 300.000/3.000/120 = Rp12.000; peralatan pendukung 600.000/3.000/120 = Rp24.000). Total BOP Rp254.400
Hasil wajib: Total Biaya Produksi Rp778.400, HPP Rp6.486,67/cup, margin 67,57%, markup 208,32%.

Menu 3: Red Velvet Milkshake — 100 cup, harga jual Rp15.000
BBB:
- Powder red velvet 2.000 gram x Rp100 = Rp200.000
- Susu UHT 12.000 ml x Rp22 = Rp264.000
- Es krim vanilla 4.000 gram x Rp50 = Rp200.000
- Susu kental manis 1.000 ml x Rp45 = Rp45.000
- Taburan bubuk red velvet 500 gram x Rp100 = Rp50.000
- Es kristal 8.000 gram x Rp2 = Rp16.000
Total BBB Rp775.000
BTKL: Barista, 2 pekerja, tarif Rp16.000/jam, durasi 2 jam, catatan konversi sama = Rp64.000
BOP:
- Cup, lid & sedotan (Bahan Penolong, langsung Rp130.000, keterangan "100 cup x Rp1.300")
- Listrik blender (Variabel, alokasi 165.000/3.000/100) = Rp5.500
- Penyusutan blender & freezer (Tetap, alokasi 495.000/3.000/100) = Rp16.500
- Air & bahan pembersih (Variabel, alokasi 300.000/3.000/100) = Rp10.000
- Penyusutan peralatan pendukung (Tetap, alokasi 600.000/3.000/100) = Rp20.000
Total BOP Rp182.000
Hasil wajib: Total Biaya Produksi Rp1.021.000, HPP Rp10.210/cup, margin 31,93%, markup 46,91%.

Menu 4: Rice Bowl Chicken Cheese — 60 bowl, harga jual Rp22.000
BBB:
- Beras 3.600 gram x Rp16 = Rp57.600
- Ayam fillet 3.600 gram x Rp50 = Rp180.000
- Tepung bumbu 900 gram x Rp28 = Rp25.200
- Saus keju 1.200 gram x Rp88 = Rp105.600
- Kentang goreng beku 1.800 gram x Rp38 = Rp68.400
- Coleslaw (kol, wortel, mayo) 1.500 gram x Rp30 = Rp45.000
- Selada 600 gram x Rp32 = Rp19.200
- Cabai & wijen (garnish) 240 gram x Rp55 = Rp13.200
- Minyak goreng 900 ml x Rp22 = Rp19.800
- Bumbu marinasi & bawang 600 gram x Rp33 = Rp19.800
Total BBB Rp553.800
BTKL: Koki, 1 pekerja, tarif Rp19.000/jam, durasi 2,5 jam, catatan "Tarif dari gaji simulasi Rp3.040.000/bulan / 160 jam" = Rp47.500
BOP:
- Bowl kemasan & sendok (Bahan Penolong, langsung Rp78.000, keterangan "60 bowl x Rp1.300")
- Gas LPG dapur (Variabel, alokasi total periode 330.000, dasar "Total bowl makanan periode ini", dasar periode 500, dasar sesi 60) = Rp39.600
- Listrik rice cooker (Variabel, alokasi 165.000/3.000/60) = Rp3.300
- Penyusutan kompor & freezer (Tetap, alokasi 495.000/3.000/60) = Rp9.900
- Air & bahan pembersih (Variabel, alokasi 300.000/3.000/60) = Rp6.000
- Penyusutan peralatan pendukung (Tetap, alokasi 600.000/3.000/60) = Rp12.000
Total BOP Rp148.800
Hasil wajib: Total Biaya Produksi Rp750.100, HPP Rp12.501,67/bowl, margin 43,17%, markup 75,98%.
```

## Catatan bahan omongan demo

- Target margin kotor minimum 40%, target operasional kopi 50%.
- Simulasi Januari 2027: Kopsu Aren turun ke 47,37% (di bawah target
  operasional, di atas batas minimum), Americano tetap sehat 67,57%,
  Rice Bowl 43,17% masih di atas batas minimum, Red Velvet jatuh ke 31,93%
  sehingga paling perlu penyesuaian harga/biaya.
- Contoh tindak lanjut langsung di aplikasi: naikkan harga Kopsu Aren ke
  Rp22.000, margin kembali 52,15%.
