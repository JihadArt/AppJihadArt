# Program Jihad PJ Pemuda Persis GG Laksana

Paket PWA GitHub Pages + backend Google Apps Script. Antarmuka mempertahankan fungsi yang sudah ada; backend tetap memakai Google Sheets sebagai sumber data.

## Isi paket
- `index.html` — aplikasi web/PWA.
- `manifest.json` — metadata instalasi PWA.
- `service-worker.js` — cache app shell; request backend tidak di-cache.
- `icon-192.png`, `icon-512.png` — ikon aplikasi.
- `Code.gs` — backend Apps Script dengan endpoint API untuk PWA.

## Deploy backend (lakukan sekali / jika Code.gs berubah)
1. Buka proyek Google Apps Script yang terhubung ke spreadsheet organisasi.
2. Ganti isi `Code.gs` dengan file `Code.gs` dari paket ini. Jangan menghapus file `Index.html` Apps Script yang mungkin masih dipakai untuk web app lama.
3. Pastikan deployment Web app menggunakan **Execute as: Me** dan akses **Anyone** (atau opsi akses organisasi yang memang dipakai anggota).
4. Deploy > Manage deployments > Edit > New version > Deploy.
5. Salin URL `/exec` deployment terbaru.
6. Buka `index.html`, cari `window.PROGRAM_JIHAD_CONFIG` dan ganti `API_URL` dengan URL `/exec` terbaru bila berbeda.

## Deploy GitHub Pages
1. Upload/replace keenam file aplikasi dari paket ini ke root repository GitHub Pages.
2. Pastikan nama file tepat: `index.html`, `manifest.json`, `service-worker.js`, `icon-192.png`, `icon-512.png`.
3. Commit changes, lalu tunggu GitHub Pages selesai publish.
4. Buka URL GitHub Pages melalui HTTPS. Jika pernah memasang versi lama, tutup aplikasi lama dan lakukan refresh keras / hapus data situs sebelum uji ulang.

## Spreadsheet yang digunakan
- `Users`: Username | Password | Nama | Role | Email | Jabatan | Status | NPA | Alamat | Pendidikan | WhatsApp | Pekerjaan | Foto
- `Program`: Tanggal | Bulan | Program | Jabatan | Status | Catatan | Tanggal Selesai

Nama sheet mengikuti konfigurasi backend yang disertakan (`Users` dan `Program`). Jangan mengubah header atau menghapus data yang sudah ada.

## Fitur yang dipertahankan
- Login anggota dan sesi login.
- Hak akses Admin, PIC, dan Anggota.
- Semua anggota yang login dapat melihat program; PIC/Admin dapat mengelola program sesuai aturan backend.
- Filter bulan, dashboard, timeline, laporan bulanan, laporan program kerja, dan ketercapaian jabatan.
- Data anggota, profil, foto, dan ubah password.
- Reminder H-1 ke PIC serta reminder manual anggota.
- Tampilan responsif dan navigasi mobile.

## Catatan penting
- Jangan menjalankan `setupSheets()` bila struktur sheet sudah benar-benar digunakan dan tidak sedang menyiapkan spreadsheet. Fungsi tersebut memastikan header; tidak menghapus data, tetapi tetap sebaiknya dilakukan dengan sadar.
- Trigger email H-1 yang sudah dibuat tetap berada di proyek Apps Script lama; mengganti isi `Code.gs` tidak otomatis menghapus trigger, tetapi pastikan trigger tetap aktif setelah deployment.
- PWA membutuhkan HTTPS. Service worker hanya menyimpan file antarmuka; data dan login tetap membutuhkan koneksi internet.
