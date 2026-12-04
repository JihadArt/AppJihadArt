# Program Jihad — UI Modern Refresh

Paket ini memperbarui tampilan antarmuka secara menyeluruh dengan layout sidebar desktop dan navigasi bawah pada ponsel. ID elemen, fungsi JavaScript, bridge API, serta koneksi backend Apps Script tetap dipertahankan.

## File GitHub Pages
- `index.html`
- `manifest.json`
- `service-worker.js`
- `icon-192.png`
- `icon-512.png`

`Code.gs` tidak perlu diganti jika backend pada versi sebelumnya sudah terpasang dan berjalan. Jika belum, gunakan file `Code.gs` yang disertakan dalam paket sebelumnya.

## Cara memasang
1. Unduh ZIP ini dan ekstrak.
2. Ganti file `index.html` di root repository GitHub Pages dengan file dari paket ini.
3. Biarkan `manifest.json`, `service-worker.js`, dan ikon yang sudah ada tetap digunakan; file-file itu juga disertakan sebagai paket lengkap.
4. Commit perubahan dan tunggu GitHub Pages selesai menerbitkan.
5. Buka ulang situs. Jika tampilan lama masih muncul, tutup PWA, lalu hapus cache/data situs atau lakukan hard refresh.

## Catatan
- UI dirombak; alur data dan handler fitur lama dipertahankan.
- Google Sheets tetap menjadi database.
- Tampilan baru belum dapat diuji dengan akun dan data produksi; lakukan uji login, dashboard, timeline, laporan, anggota, profil, dan aksi PIC/Admin setelah deploy.
