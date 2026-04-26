# Job & Training Tracker

Personal tracker untuk lamaran kerja, pelatihan, dan sertifikasi. Data disimpan di Google Sheets, backend via Apps Script, frontend di-deploy ke Vercel.

---

## Struktur Proyek

```
jobtracker/
├── frontend/
│   └── index.html          # Single-file web app (deploy ke Vercel)
├── appscript/
│   └── Code.gs             # Backend Apps Script (deploy sebagai Web App)
└── job_tracker_v2.xlsx     # Template Google Sheets (upload & jadikan Google Sheets)
```

---

## Sheet Structure

| Sheet | ID Format | Fungsi |
|---|---|---|
| 📋 Job Tracker | `JOB-001` | Track semua lamaran kerja |
| 🎓 Training Tracker | `TRN-001` | Track pelatihan & sertifikasi |
| 📥 Wishlist Job | `WLJ-001` | Simpan lowongan yang belum diapply |
| 📥 Wishlist Pelatihan | `WLT-001` | Simpan pelatihan yang belum didaftar |
| 📊 Dashboard | — | Summary otomatis (formula-driven) |
| 📄 CV Registry | — | Version control CV, editable langsung di sheet |

---

## Setup — Langkah Demi Langkah

### 1. Siapkan Google Sheets

1. Buka `job_tracker_v2.xlsx` → Upload ke Google Drive
2. Klik kanan → **Open with Google Sheets** (bukan preview)
3. Salin **Spreadsheet ID** dari URL:
   ```
   https://docs.google.com/spreadsheets/d/SPREADSHEET_ID_ADA_DI_SINI/edit
   ```

---

### 2. Deploy Apps Script (Backend)

1. Di Google Sheets → **Extensions → Apps Script**
2. Hapus semua kode default, paste isi `appscript/Code.gs`
3. Ganti dua baris berikut di bagian atas file:
   ```javascript
   const SECRET_TOKEN = "isi_token_rahasia_sesukamu"; // contoh: "fais-tracker-2026"
   const SS_ID = "paste_spreadsheet_id_dari_langkah_1";
   ```
4. Klik **Deploy → New deployment**
   - Type: **Web App**
   - Execute as: **Me**
   - Who has access: **Anyone** *(token jadi autentikasi)*
5. Klik **Deploy** → copy **Web App URL** (format: `https://script.google.com/macros/s/.../exec`)

---

### 3. Setup Email Reminder Otomatis

1. Masih di Apps Script → klik **⏰ Triggers** (ikon jam di sidebar kiri)
2. Klik **+ Add Trigger**:
   - Function: `sendDailyReminder`
   - Event source: **Time-driven**
   - Type: **Day timer**
   - Time: **8:00 AM – 9:00 AM**
3. Klik **Save** → izinkan akses Gmail saat diminta
4. Reminder akan dikirim otomatis setiap hari ke email Google Account kamu, berisi follow-up yang overdue dan dalam 7 hari ke depan

---

### 4. Setup Frontend

1. Buka `frontend/index.html`
2. Ganti dua baris konfigurasi di bagian atas `<script>`:
   ```javascript
   const API_URL = "paste_web_app_url_dari_langkah_2";
   const TOKEN   = "isi_token_yang_sama_dengan_di_Code.gs";
   ```
3. Simpan file

---

### 5. Deploy ke Vercel

**Cara 1 — Drag & Drop (paling simpel):**
1. Buka [vercel.com](https://vercel.com) → Login
2. Klik **Add New → Project**
3. Drag folder `frontend/` ke area upload
4. Klik **Deploy** — selesai

**Cara 2 — Via Git:**
```bash
# Inisialisasi repo
git init
git add frontend/
git commit -m "init job tracker"

# Push ke GitHub → connect di Vercel dashboard
```

Vercel akan otomatis deploy setiap kali ada push ke `main`.

---

## Cara Pakai

### Tambah Lamaran
1. Buka tab **Jobs** → klik **+ Tambah Lamaran**
2. Isi form → **Simpan**
3. Data langsung masuk ke Google Sheets

### Dari Wishlist ke Lamaran
1. Tab **Wishlist Job** → klik tombol **→ Apply** pada baris yang ingin diapply
2. Form "Tambah Lamaran" akan terbuka dengan data pre-filled
3. Lengkapi dan simpan

### Follow-up Reminder
- Kolom **Follow-up Date** di Job Tracker → isi tanggal rencana follow-up
- Dashboard otomatis menampilkan follow-up ≤ 7 hari ke depan
- Email reminder dikirim otomatis jam 08.00 setiap hari (jika trigger sudah disetup)

### CV Registry
- Edit langsung di Google Sheets (tidak perlu lewat web app)
- Gunakan format versi: `v1`, `v1.1`, `v2`, dst.
- Kolom "Perubahan dari Versi Sebelumnya" berfungsi sebagai changelog

---

## API Reference (Apps Script)

Base URL: `{WEB_APP_URL}?token={TOKEN}`

| Method | Resource | Aksi |
|---|---|---|
| GET | `?resource=jobs` | Ambil semua lamaran |
| GET | `?resource=training` | Ambil semua pelatihan |
| GET | `?resource=wishlist-job` | Ambil wishlist job |
| GET | `?resource=wishlist-training` | Ambil wishlist pelatihan |
| GET | `?resource=cv` | Ambil CV registry |
| GET | `?resource=dashboard` | Ambil dashboard summary + followups |
| POST | `{action:"add", resource, data}` | Tambah baris baru |
| POST | `{action:"update", resource, id, data}` | Update baris by ID |
| POST | `{action:"delete", resource, id}` | Hapus baris by ID |

---

## Troubleshooting

**Data tidak muncul di web app**
- Cek apakah `API_URL` dan `TOKEN` di `index.html` sudah benar
- Pastikan Apps Script sudah di-deploy ulang setelah edit (`Deploy → Manage → Edit → Deploy`)
- Buka browser console (`F12`) → cek error fetch

**Email reminder tidak terkirim**
- Cek Apps Script Triggers sudah terset
- Cek Executions log di Apps Script untuk error
- Pastikan akses Gmail sudah diizinkan saat setup trigger

**ID duplikat**
- ID di-generate dari jumlah baris existing; jika ada baris kosong di tengah sheet, ID bisa collision
- Solusi: hapus baris kosong di sheet, atau edit ID manual di Google Sheets

**CORS error**
- Normal saat buka `index.html` langsung dari file lokal
- Harus diakses via Vercel URL (atau `localhost` dengan server)

---

## Notes

- Token di `CODE.gs` dan `index.html` **harus sama persis** — ini satu-satunya lapisan autentikasi
- Jangan share `API_URL` + `TOKEN` secara publik; ini private tracker
- Google Sheets bisa diedit langsung — perubahan akan langsung terefleksi di web app saat refresh
- Apps Script free tier: 6 menit eksekusi/run, 20.000 URL fetch/hari — lebih dari cukup untuk single user
