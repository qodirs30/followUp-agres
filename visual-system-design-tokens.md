# `STYLE.md` — Visual System & Design Tokens

## 1. Visual Direction

* **Vibe:** Crisp, utilitarian, bersih seperti aplikasi produktivitas modern (Linear / Notion light mode) yang dipadukan dengan aksen hijau WhatsApp yang fungsional.
* **Theme:** Light Mode sebagai default (optimal dibaca di bawah lampu terang toko retail).
* **Anti-Slop Rules:**
  * Dilarang menggunakan background gradient warna-warni.
  * Dilarang menggunakan drop-shadow tebal/blur berlebihan (`shadow-xl`, `shadow-2xl`). Gunakan border tipis `1px solid` yang tegas untuk memisahkan elemen.
  * Hindari sudut terlalu bulat pada container besar; gunakan radius konsisten (`8px`–`12px`).

---

## 2. Color Palette

| Role | Token / Hex | Tailwind Class | Penggunaan |
| :--- | :--- | :--- | :--- |
| **App Background** | `#F8FAFC` | `bg-slate-50` | Latar belakang utama aplikasi |
| **Surface / Card** | `#FFFFFF` | `bg-white` | Kartu customer, modal, bottom nav |
| **Border Default** | `#E2E8F0` | `border-slate-200` | Garis tepi kartu, input, divider |
| **Text Primary** | `#0F172A` | `text-slate-900` | Nama customer, heading, angka utama |
| **Text Secondary** | `#475569` | `text-slate-600` | Nama produk, label form, subteks |
| **Text Muted** | `#94A3B8` | `text-slate-400` | Placeholder, timestamp, metadata |
| **Primary (WA Action)** | `#16A34A` | `bg-green-600` (hover: `bg-green-700`) | Tombol Kirim WA, progress bar aktif |
| **Primary Soft** | `#F0FDF4` | `bg-green-50 text-green-700` | Badge "Sudah di-WA", status aktif |
| **Warning / Cutoff** | `#D97706` | `bg-amber-600` / `bg-amber-50 text-amber-700` | Banner lewat jam 15:00, tombol Override |
| **Danger / Overdue** | `#DC2626` | `bg-red-50 text-red-600` | Badge overdue, tombol hapus data |

---

## 3. Typography

* **Primary Font (UI & Body):** `Plus Jakarta Sans` atau `Inter` (clean, mudah dibaca di layar kecil).
* **Monospace Font (Data):** `JetBrains Mono` — wajib dipakai untuk:
  * Counter target (`4 / 10`)
  * Jam cutoff (`15:00 WIB`)
  * Nomor WhatsApp (`62812-3456-7890`)
  * Tanggal pembelian

### Type Scale

* **Page Title:** `text-lg font-semibold tracking-tight text-slate-900` (18px)
* **Card Title (Customer Name):** `text-base font-semibold text-slate-900` (16px)
* **Body / Product Name:** `text-sm font-medium text-slate-700` (14px)
* **Meta / Caption / Badge:** `text-xs font-medium` (12px)

---

## 4. Component Standards

### Cards

```html
<!-- Standard Customer Card -->
<div class="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3 transition-colors hover:border-slate-300">
```

### Buttons

* **Primary WA Button:** `h-10 px-4 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors`
* **Cutoff Override Button:** `h-10 px-4 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 hover:bg-amber-100 text-sm font-medium`
* **Secondary / Ghost Button:** `h-10 px-4 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-medium`

### Inputs

* `h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/15`

### Badges

* `inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium` (jangan pakai `rounded-full` untuk semua badge agar terkesan lebih rapi dan terstruktur).

---

## 5. Spacing & Layout Constraints

* **Container Max Width:** `max-w-2xl mx-auto px-4` (optimal untuk list fokus, tidak terlalu lebar di desktop).
* **Bottom Padding (Mobile):** `pb-24` agar konten terbawah tidak tertutup Bottom Navigation Bar.
* **Card Gap:** `space-y-3` (12px antar kartu customer).
* **Section Gap:** `space-y-6` (24px antar grup utama).