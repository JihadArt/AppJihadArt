# Program Jihad — GitHub Pages PWA

Paket ini berisi enam file untuk dipasang di GitHub Pages:

- `index.html` — antarmuka aplikasi dan penghubung API Google Apps Script (sudah digabung dalam satu file).
- `manifest.json` — identitas dan pengaturan instalasi PWA.
- `service-worker.js` — cache aplikasi dan pembaruan versi.
- `icon-192.png` dan `icon-512.png` — ikon aplikasi.
- `README.md` — petunjuk singkat.

## Pembaruan tampilan

Versi ini merapikan tampilan desktop dan HP, membuat navigasi lebih konsisten, memperbaiki tata letak kartu dashboard, timeline, laporan, data anggota, profil, serta dialog. ID elemen, event handler, dan alur data yang sudah ada dipertahankan agar fungsi aplikasi tidak berubah. Pengguliran halaman utama menggunakan scroll dokumen; area tabel dan dialog tetap dapat digulir secara terpisah.

## Cara memasang / memperbarui

1. Ekstrak ZIP.
2. Unggah keenam file ke root repository GitHub (gantikan file lama).
3. Buka **Settings → Pages**, pilih branch utama dan folder `/ (root)`, lalu simpan.
4. Tunggu GitHub Pages selesai membangun situs, kemudian buka ulang alamat GitHub Pages.
5. Jika PWA sudah terpasang, tutup aplikasi sepenuhnya lalu buka kembali agar service worker versi baru aktif. Bila masih menampilkan tampilan lama, buka situs dari Chrome dan lakukan refresh.

## Backend

Google Apps Script tetap menjadi backend dan spreadsheet tetap menjadi sumber data. URL deployment API tersimpan di dalam `index.html`. Jangan unggah file `Code.gs` ke repository publik. Jika backend berubah, pastikan deployment Apps Script sudah diperbarui dan URL API di dalam `index.html` sesuai.

Catatan: paket sudah diperiksa secara sintaksis, tetapi integrasi live ke spreadsheet tetap perlu diuji setelah diunggah ke GitHub Pages dan deployment Apps Script.
