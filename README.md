# Program Jihad — GitHub Pages PWA

## Isi folder
- `index.html` — tampilan aplikasi sekaligus penghubung ke Google Apps Script.
- `manifest.json` — identitas aplikasi saat dipasang.
- `service-worker.js` — cache dasar agar tampilan aplikasi bisa dibuka kembali saat offline.
- `icon-192.png` dan `icon-512.png` — ikon aplikasi sementara.

## Cara pasang
1. Di Google Apps Script, pasang versi `Code.gs` backend yang sudah disiapkan pada percakapan ini, lalu **Deploy > Manage deployments > Edit > New version > Deploy**.
2. Buat repository GitHub, lalu unggah lima file di atas beserta README ini ke bagian utama (root) repository.
3. Buka **Settings > Pages**. Pilih **Deploy from a branch**, branch `main`, folder `/ (root)`, lalu Save.
4. Buka alamat GitHub Pages yang diberikan. Gunakan Chrome untuk memasang aplikasi.

URL Apps Script sudah ditanam di dalam `index.html`. Jika URL deployment berubah, cari `API_URL` di bagian script awal `index.html` lalu ganti URL-nya.

**Penting:** jangan unggah file backend `Code.gs` ke repository GitHub publik. File backend dipasang di editor Google Apps Script. Data dan proses login tetap membutuhkan koneksi internet; cache offline hanya menyimpan kerangka tampilan aplikasi.

Ikon saat ini masih ikon sementara bertuliskan PJ, bukan logo resmi organisasi.
