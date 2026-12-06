# Program Jihad PJ Pemuda Persis GG Laksana — PWA

## Isi paket
- `index.html` — frontend mobile-first, mempertahankan seluruh menu dan fungsi pada sumber asli.
- `manifest.json` — metadata instalasi PWA.
- `sw.js` — cache app shell agar halaman dapat dibuka kembali saat koneksi terputus (data tetap memerlukan internet).
- `Code.gs` — backend Apps Script sumber, dengan satu tambahan route API untuk fitur reminder anggota.

## Pasang di GitHub Pages
1. Buat repository GitHub, misalnya `ProgramJihad`.
2. Upload **index.html, manifest.json, dan sw.js** ke root repository.
3. Aktifkan GitHub Pages dari Settings → Pages → Deploy from a branch → `main` → `/ (root)`.
4. Buka URL GitHub Pages melalui Chrome Android. Gunakan tombol **INSTALL APP** atau menu Chrome → Install app / Tambahkan ke layar utama.

## Backend Apps Script
1. Buka project Apps Script yang terhubung ke spreadsheet organisasi.
2. Perbarui file backend dengan isi `Code.gs` dari paket ini.
3. Deploy → Manage deployments → Edit deployment → pilih **New version** → Deploy.
4. Pastikan URL deployment Web App tetap sama dengan endpoint yang dipakai pada `index.html` (variabel `API_URL` di bagian `pwa-api-bridge`).
5. Jalankan `setupSheets()` hanya jika sheet/heading perlu disiapkan; fungsi ini dirancang tidak menghapus data lama.
6. Pastikan akses Web App sesuai kebijakan organisasi dan akun yang digunakan.

## Catatan penting
- Logo header dan login tetap memakai URL gambar Google Drive yang sama dengan sumber asli. Tidak digambar ulang atau diganti.
- Semua fitur utama lama dipertahankan: login, dashboard, program, timeline, laporan, data anggota, profil, foto, ubah password, update program, dan reminder.
- PWA menyimpan app shell, bukan data organisasi. Login, sinkronisasi, unggah foto, email reminder, dan pembacaan spreadsheet tetap membutuhkan internet.
- Jika URL deployment Apps Script berubah, ubah `API_URL` pada `index.html` agar sesuai.
