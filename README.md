# Kalkulator HPP KOPI.PUSKOT

Aplikasi web statis berbasis Vite dan JavaScript vanilla untuk menghitung HPP
full costing per batch. Riwayat perhitungan disimpan di `localStorage`.

## Menjalankan aplikasi

```bash
npm install
npm run dev
```

Buka URL lokal yang ditampilkan Vite, biasanya `http://localhost:5173`.

## Tes dan build

```bash
npm test
npm run build
```

Build produksi berada di folder `dist/`. Untuk membuka hasil build melalui
server lokal:

```bash
npm run preview
```

Buka URL preview yang ditampilkan Vite, biasanya `http://localhost:4173`.
Jalankan preview dari folder hasil build, bukan membuka file HTML melalui
`file://`, agar aset dan modul berjalan sesuai konfigurasi Vite.

Menu dan harga jual mengikuti data aktual Kopi Pusat Kota Banjarmasin. Rincian
biaya pada data contoh merupakan simulasi/estimasi harga pasar.
