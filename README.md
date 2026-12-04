# Program Jihad — PWA GitHub Pages

Frontend PWA mobile-first untuk backend Google Apps Script yang diberikan.

## Prinsip kompatibilitas

- `Code.gs` disalin apa adanya dari file backend yang diberikan.
- Logika bisnis, role Admin/PIC/Anggota, aturan akses, dan struktur Google Sheets tidak ditulis ulang.
- `index.html` mempertahankan markup dan JavaScript aplikasi sumber; hanya lapisan tampilan ditambah melalui `mobile.css`.
- Adapter `google.script.run` mengalihkan panggilan frontend ke `doPost` + `postMessage` yang sudah tersedia di backend.

## 1. Deploy backend Apps Script

1. Buka project Google Apps Script yang terhubung dengan Spreadsheet.
2. Pastikan `Code.gs` sama dengan backend asli yang Anda gunakan.
3. Deploy > New deployment > Web app.
4. Execute as: **Me**.
5. Who has access: pilih sesuai kebijakan akses organisasi (umumnya **Anyone** jika aplikasi anggota perlu mengakses tanpa login Google).
6. Deploy dan salin URL Web App yang berakhiran `/exec`.

> Jangan mengganti deployment lama sebelum memastikan URL dan izin aksesnya benar.

## 2. Hubungkan URL Apps Script

Buka `index.html` (bukan `pwa.js`), cari konfigurasi `GAS_WEB_APP_URL` pada script adapter di bagian `<head>`, lalu ganti:

`PASTE_URL_WEB_APP_APPS_SCRIPT_DI_SINI`

dengan URL `/exec` dari deployment Apps Script.

Contoh format URL: `https://script.google.com/macros/s/DEPLOYMENT_ID/exec`

## 3. Publikasikan ke GitHub Pages

1. Buat repository GitHub baru.
2. Upload seluruh isi folder hasil ekstrak ZIP ini ke root repository.
3. Buka Settings > Pages.
4. Source: Deploy from a branch.
5. Branch: `main`, folder: `/ (root)`.
6. Simpan dan tunggu URL GitHub Pages aktif.

PWA wajib diakses melalui HTTPS (GitHub Pages sudah HTTPS).

## 4. Pasang di HP

- Android: buka URL GitHub Pages di Chrome > menu ⋮ > Install app / Add to Home screen.
- iPhone: buka URL di Safari > Share > Add to Home Screen.

## Catatan kompatibilitas dari pemeriksaan kode

API `doPost` pada backend yang diberikan sudah menyediakan pemetaan untuk login, logout, profil, bulan, program, timeline, laporan, update program, data anggota, simpan anggota, dan foto anggota.

Ada satu fungsi frontend lama bernama `kirimReminderAnggota` yang belum dimasukkan ke `apiDispatch_` pada backend yang diberikan. Karena permintaan Anda melarang perubahan cara kerja/backend, fungsi ini tetap ditampilkan tetapi tidak dapat dijalankan dari PWA sampai action API tersebut ditambahkan di Apps Script. Saya sengaja tidak mengubah `Code.gs`.

## Struktur

- `index.html` — frontend sumber dengan adapter API PWA.
- `Code.gs` — backend sumber, disalin tanpa perubahan.
- `mobile.css` — lapisan tampilan responsif/mobile-first.
- `pwa.js` — registrasi service worker.
- `sw.js` — cache app shell agar aplikasi bisa dibuka kembali saat offline (data tetap membutuhkan koneksi).
- `manifest.webmanifest` — metadata instalasi PWA.
- `icons/icon.svg` — ikon aplikasi.

## Penting

PWA ini tidak menyimpan atau mengubah database sendiri. Google Sheets dan Apps Script tetap menjadi sumber data. Cache offline hanya menyimpan shell aplikasi; operasi login, data, laporan, unggah foto, dan update program tetap memerlukan internet.


## Perbaikan koneksi login PWA

Versi ini memperbaiki penerimaan balasan `postMessage` dari Google Apps Script.
HTMLService dapat memakai iframe sandbox bertingkat, sehingga sumber pesan
(`event.source`) tidak selalu menunjuk ke iframe POST terluar. PWA sekarang
mencocokkan balasan memakai `requestId` unik dari permintaan aktif.


## Pembaruan tampilan minimalis

Paket ini memakai gaya visual minimalis hijau-putih untuk layar HP: kartu lebih
bersih, tombol lebih sederhana, login berwarna putih dengan logo Jihad Art
lebih besar, dan navigasi bawah yang ringkas. Perubahan hanya pada CSS,
referensi logo lokal, metadata warna PWA, serta versi cache service worker;
fungsi aplikasi dan alur data tetap dipertahankan.
