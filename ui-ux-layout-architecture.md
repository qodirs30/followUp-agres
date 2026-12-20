# `DESIGN.md` — UI/UX & Layout Architecture

## 1. Design Philosophy

* **Operational First, Zero Fluff:** Ini alat kerja harian sales, bukan *landing page* marketing. Tidak ada hero banner besar, tidak ada ilustrasi 3D generik, dan tidak ada animasi berlebihan.
* **Mobile-First, Desktop-Ready:** Mayoritas sales akan membuka aplikasi ini di HP agar langsung melompat ke aplikasi WhatsApp, atau di browser laptop berdampingan dengan WhatsApp Web.
* **Thumb-Friendly Actions:** Tombol aksi utama (**Kirim WA** dan **+ Tambah Customer**) harus mudah dijangkau ibu jari di layar HP.

---

## 2. Navigation Structure

Menggunakan **3 Tab Utama**:

* **Mobile:** Fixed Bottom Navigation Bar (3 item).
* **Desktop:** Compact Top Navigation Bar (`max-w-3xl mx-auto` centered container agar tampilan tetap fokus dan tidak melebar kosong).

| Tab | Icon | Fungsi Utama |
| :--- | :--- | :--- |
| **Hari Ini** | `CheckCircle2` / `Inbox` | Focus view: Progress target harian, status jam cutoff, dan antrean customer yang harus di-WA hari ini. |
| **Database** | `Users` | Daftar seluruh customer, search bar, filter status, dan tombol tambah/edit customer. |
| **Pengaturan** | `Settings` | Profil sales, target & jam cutoff, editor template pesan WA, serta Export/Import data. |

---

## 3. Screen-by-Screen Blueprint

### Screen 1: Hari Ini (Focus View)

1. **Top Status Header (Compact):**
   * Sapaan singkat + nama sales (misal: *"Halo, Qodir"*) dan indikator jam real-time.
   * **Daily Target Bar:** Progress bar horizontal tipis dengan angka monospace tegas: `4 / 10 Target Hari Ini`.
   * **Cutoff Banner (Kondisional):**
     * Jika `< 15:00`: Badge hijau kecil `Aktif s/d 15:00 WIB`.
     * Jika `>= 15:00`: Banner amber lembut: *"Lewat jam 15:00 WIB — Sisa antrean otomatis digeser ke besok."*
2. **Template Selector (Quick Pill):**
   * Dropdown/pill kecil di atas daftar kartu untuk memilih template default yang akan dipakai saat klik WA (misal: `Template: Cek Kondisi H+3`).
3. **Customer Queue Cards:**
   * Setiap kartu menampilkan:
     * **Baris 1:** Nama Customer (bold) + Badge status (`Overdue 2 hari` / `Hari ini` / `Sudah di-WA`).
     * **Baris 2:** Ikon laptop + Nama Produk (misal: *Asus Vivobook 14*) + Tanggal Beli.
     * **Baris 3 (Opsional):** Catatan singkat (muted text, max 1 baris).
     * **Action Row:**
       * Tombol utama lebar: **`Kirim WA`** (Hijau saat aktif, Amber outline *"Kirim Tetap"* saat cutoff).
       * Tombol ikon sekunder: `Preview Pesan` / `Tandai Selesai`.
4. **Empty / Target Reached State:**
   * Jika antrean kosong atau target `10/10` tercapai: Tampilkan state bersih *"Target hari ini tercapai! Sisa customer bisa dilanjutkan besok."*

### Screen 2: Database Customer

1. **Sticky Search & Filter Bar:**
   * Input search (*"Cari nama atau tipe laptop..."*).
   * Filter chips horizontal: `Semua`, `Belum`, `Sudah Hari Ini`, `Selesai`.
2. **Customer List:**
   * List padat (*compact list*) berisi Nama, Produk, Nomor WA (monospace), dan tanggal follow-up berikutnya.
   * Klik item untuk membuka **Detail / Edit Drawer** (riwayat follow-up + edit data + hapus).
3. **Floating Action Button (FAB) / Primary Button:**
   * Tombol `+ Tambah Customer` yang membuka **Bottom Sheet (Mobile)** atau **Modal (Desktop)**.

### Screen 3: Pengaturan

Dibagi menjadi 3 section card yang rapi:

1. **Profil & Target:** Input Nama Sales, Nama Toko, Target Harian (angka), Jam Cutoff (time picker).
2. **Template Pesan WA:** List template yang bisa ditambah/edit. Di bawah textarea editor, tampilkan **Clickable Variable Chips** (`{nama}`, `{produk}`, `{sales}`, `{toko}`) agar sales tinggal klik untuk menyisipkan variabel, plus **Live Preview** dengan data contoh.
3. **Backup & Restore Data:** Tombol `Export JSON`, `Import JSON`, dan `Export CSV` dengan peringatan singkat bahwa data tersimpan lokal di browser.

---

## 4. Interaction Flow: Klik "Kirim WA"

1. User klik **`Kirim WA`** pada kartu customer.
2. Browser membuka `wa.me` di tab baru.
3. Di aplikasi, muncul **Confirmation Toast / Modal kecil**:
   * *"Sudah kirim pesan ke \[Nama\]?"*
   * Pilihan tombol:
     * **`Sudah — Jadwalkan +14 Hari`** (Primary)
     * **`Sudah — Selesai Total`** (Secondary)
     * **`Batal / Belum Jadi`** (Ghost)
4. Setelah dikonfirmasi, counter target harian langsung bertambah (`+1`) dan kartu berpindah ke bagian bawah (status `Sudah Hari Ini`).