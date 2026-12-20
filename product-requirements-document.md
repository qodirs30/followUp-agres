# `PRD.md` — Product Requirements Document

## 1. Overview

* **Nama Produk:** Agres FollowUp (`followup.agresidsemarang.com`)
* **Tujuan:** Aplikasi web *local-first* yang ringan dan cepat untuk membantu tim sales toko laptop (AGRES.ID Semarang) melakukan *after-sales follow-up* via WhatsApp secara konsisten, terukur, dan personal tanpa terasa seperti spam.
* **Target Pengguna:** Sales Representative (misal: Qodir, Rehan, Ranenta) yang mengelola daftar customer masing-masing dari HP maupun laptop.
* **Arsitektur:** *Local-first* (tanpa login/server di tahap MVP). Semua data tersimpan di perangkat masing-masing menggunakan `localStorage` / `IndexedDB` dengan fitur Backup/Restore (Export & Import JSON/CSV).

---

## 2. Core Features & User Stories

### A. Profil Sales & Pengaturan (Personalization)

* Setiap sales dapat mengatur profilnya sendiri di halaman **Pengaturan**:
  * **Nama Sales** (contoh: Qodir, Rehan, Ranenta)
  * **Nama Toko** (default: `AGRES.ID Semarang`)
  * **Target Harian** (default: `10` customer/hari)
  * **Jam Cutoff** (default: `15:00` WIB)
* Profil ini otomatis digunakan untuk mengisi variabel di template pesan WhatsApp.

### B. Manajemen Database Customer

* **Quick Add Form** (minimalis agar input < 15 detik):
  * `name` (Wajib) — Nama customer.
  * `phone` (Wajib) — Nomor WhatsApp. Sistem otomatis menormalisasi format (`0812...` atau `+62 812...` menjadi `62812...`).
  * `product` (Wajib) — Tipe laptop/barang yang dibeli (misal: *Asus Vivobook 14 OLED*).
  * `purchaseDate` (Default: hari ini) — Tanggal pembelian.
  * `nextFollowUpDate` (Default: H+3 dari tanggal beli) — Jadwal follow-up berikutnya.
  * `notes` (Opsional) — Konteks tambahan (misal: *"buat kuliah arsitektur"*, *"minta dibantu install Office"*).
* **Search & Filter:** Pencarian instan berdasarkan nama, nomor WA, atau tipe laptop. Filter berdasarkan status (`Belum`, `Sudah Hari Ini`, `Selesai`, `Semua`).
* **Edit & Hapus:** Sales dapat memperbarui catatan, menjadwalkan ulang, atau menghapus data customer.

### C. Logika Antrean Harian & Jam Cutoff (15:00 WIB)

* **Daily Progress Tracker:** Menampilkan progres real-time `Sudah Di-follow-up Hari Ini / Target Harian` (misal: `4 / 10`).
* **Antrean Hari Ini (`Today's Queue`):** Otomatis menampilkan customer dengan `nextFollowUpDate <= hari ini` dan status belum selesai, diurutkan dari yang paling lama tertunda (*overdue* di atas).
* **Aturan Cutoff (Jam 15:00 WIB):**
  * **Sebelum 15:00 (`Active Window`):** Tombol **"Kirim WA"** aktif penuh (hijau).
  * **Setelah 15:00 (`Cutoff Mode`):**
    * Muncul banner notifikasi: *"Sudah lewat jam 15:00 WIB. Sisa antrean otomatis digeser ke besok pagi."*
    * Tombol utama berubah menjadi mode tertahan (*muted/amber*) dengan opsi **"Kirim Tetap (Override)"** untuk kondisi darurat atau jika customer chat duluan.
    * Customer yang belum dihubungi hari ini tidak hilang, melainkan otomatis tetap berada di urutan teratas pada keesokan harinya.

### D. Template Pesan Dinamis & Integrasi WhatsApp

* Sales dapat membuat, mengedit, dan memilih beberapa preset template pesan:
  * **Template 1 (H+3 — Cek Kondisi):** Tanya kabar & kondisi laptop.
  * **Template 2 (H+14 — Soft Touch / Review):** Minta feedback & arahkan review Google Maps.
  * **Template 3 (H+90 — Maintenance):** Info layanan cleaning/upgrade RAM & SSD.
* **Variabel Dinamis:** `{nama}`, `{produk}`, `{sales}`, `{toko}`, `{catatan}`.
* **Aksi 1-Klik Kirim WA:**
  1. Merender template dengan data customer + profil sales.
  2. Membuka `https://wa.me/{phone}?text={encodedMessage}` di tab baru / aplikasi WA.
  3. Langsung menampilkan konfirmasi cepat (*Quick Action Sheet*) untuk menandai status:
     * **Tandai Selesai Hari Ini** (+ opsi jadwalkan follow-up berikutnya: `+14 hari`, `+30 hari`, `+90 hari`, atau `Selesai Total`).

### E. Data Safety (Backup & Restore)

* Karena berbasis *local-first*, halaman Pengaturan wajib menyediakan:
  * **Export JSON** (backup penuh termasuk profil, template, dan riwayat).
  * **Import JSON** (restore data saat pindah HP/browser).
  * **Export CSV** (untuk rekap ke Google Sheets jika sewaktu-waktu dibutuhkan).

---

## 3. Data Schema (TypeScript)

```typescript
export type FollowUpStatus = 'pending' | 'contacted_today' | 'completed';

export interface SalesProfile {
  salesName: string;
  storeName: string;
  dailyTarget: number;      // default: 10
  cutoffHour: number;       // default: 15 (15:00)
  cutoffMinute: number;     // default: 0
}

export interface MessageTemplate {
  id: string;
  title: string;            // e.g., "Cek Kondisi (H+3)"
  body: string;             // e.g., "Halo Kak {nama}, saya {sales} dari {toko}..."
}

export interface FollowUpLog {
  date: string;             // ISO string
  templateUsed: string;
  note?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;            // Normalized: 628xxxx
  product: string;          // e.g., "Asus Vivobook Go 14"
  purchaseDate: string;     // YYYY-MM-DD
  nextFollowUpDate: string; // YYYY-MM-DD
  notes?: string;
  status: FollowUpStatus;
  lastContactedAt?: string; // ISO string
  history: FollowUpLog[];
  createdAt: string;
}
```

---

## 4. Tech Stack Recommendation

* **Framework:** Next.js (App Router) + TypeScript
* **Styling:** Tailwind CSS + Lucide React (icons)
* **State & Persistence:** Zustand (dengan middleware `persist` ke `localStorage`) atau custom hook `localStorage`
* **Deployment:** Vercel (Custom Domain: `followup.agresidsemarang.com`)