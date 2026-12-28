# Agres FollowUp

Aplikasi kerja sales AGRES.ID Semarang untuk follow-up personal via WhatsApp. Modul JavaScript mengelola CRM lokal; `glass.jsx` memasang komponen React Liquid Glass untuk navigasi dan kontrol interaktif. React dan CSS dibundel lokal dengan esbuild, tanpa CDN atau Next.js. AI Coach dan perapian template menggunakan API server.

## Jalankan

Gunakan Node.js 20 atau lebih baru. Jalankan `npm ci` setelah mengunduh proyek atau memperbarui `package-lock.json`. Di Windows, klik dua kali **`Jalankan Agres FollowUp.cmd`**, lalu buka alamat yang tercetak di jendela terminal. Biarkan jendela itu terbuka selama memakai preview lokal.

Alternatif melalui terminal dengan Node.js 20 atau lebih baru, dari folder proyek:

```sh
npm run dev
```

Buka **http://localhost:4173**. Port dapat diatur melalui variabel `PORT`. Gunakan server HTTP, bukan klik ganda `index.html`. Mulai ulang server setelah mengubah `glass.jsx` atau `glass-theme.css` untuk membangun ulang bundel.

## AI Coach: konfigurasi Google AI Studio

1. Gunakan API key dari **proyek Free Tier tanpa billing aktif**. Periksa [harga](https://ai.google.dev/gemini-api/docs/pricing) dan [kuota proyek](https://aistudio.google.com/rate-limit). Kode aplikasi tidak dapat mengubah atau menjamin tier penagihan suatu key.
2. Di Vercel → Project Settings → Environment Variables, simpan `GEMINI_API_KEY` sebagai secret server, lalu redeploy **repositori lengkap**, bukan hanya `dist/`. Hapus variabel client lama dan rotasi key lama jika sudah pernah dipublikasikan. Untuk lokal, pasang variabel itu di environment proses sebelum `npm run dev`.
3. Buka **AI Coach**. Browser mengirim hanya pertanyaan yang diketik ke `POST /api/chat`; jangan masukkan data rahasia customer. Respons chat tidak di-cache oleh PWA. Tanpa key atau tanpa internet fitur lokal tetap bekerja.
4. Urutan chat: `gemini-3.5-flash-lite` → `gemma-4-31b-it` → `gemini-4-hydrogen` → `gemini-3.8-flash`. Setiap model dicoba maksimal sekali. HTTP 429/500/503 atau timeout memicu jeda 1–2 detik sebelum pindah; model 404 dilewati. Kredensial ditolak atau pemblokiran konten menghentikan permintaan. Log server hanya menyebut model, status/kesuksesan dan nomor percobaan, tanpa isi chat atau key.
5. Aplikasi tidak mempunyai fitur nota/OCR. Tidak ada gambar, database customer, atau lampiran yang otomatis dikirim ke Google. Fallback tidak menambah kuota dan tidak mengatasi limit bersama satu proyek. Untuk deployment publik, terapkan rate limit di Vercel Firewall pada `/api/chat` agar kuota tim tidak mudah dihabiskan pihak lain.

## Mulai memakai

1. Di **Pengaturan**, simpan nama sales dan toko. Target awal 10 customer/hari dan cutoff awal 15:00 WIB.
2. Klik **Tambah Customer**. Nomor `08…` atau `+62…` dinormalisasi; jadwal awal tiga hari setelah pembelian. Untuk follow-up sekarang, isi tanggal jatuh tempo hari ini.
3. Di **Hari Ini**, pilih template, lihat preview, lalu tekan **Kirim WA**. WA terbuka dengan draf; sales sendiri yang menekan kirim di WhatsApp. Kembali ke aplikasi dan konfirmasi (+14, +30, +90 hari atau selesai total). Membuka WA atau membatalkan tidak menambah progres.
4. Setelah cutoff, antrean tidak dihapus atau dimajukan tanggal aslinya: customer tetap diprioritaskan esok hari. Gunakan **Kirim Tetap** jika perlu. Semua hitungan harian menggunakan WIB meskipun perangkat di zona waktu lain.
5. Di **Database**, cari nama/produk/nomor atau gunakan filter. Klik customer untuk mengedit, melihat riwayat, atau menghapus dengan konfirmasi.

## Sales Projek atau Database Customer?

**Sales Projek** adalah pipeline sebelum penjualan: catat perusahaan, PIC, tahap penawaran dan tanggal tindak lanjut tanpa membuat transaksi fiktif. **Database Customer** hanya untuk pembelian yang sudah terjadi, termasuk pembelian perusahaan. Hanya customer pembelian yang masuk antrean purnajual Hari Ini. Menutup projek sebagai menang tidak otomatis membuat transaksi; masukkan pembelian setelah detail produk dan tanggal benar-benar diketahui. Data lama tidak dipindahkan berdasarkan segmen saja. Backup JSON mencakup kedua daftar; CSV customer tetap khusus pembelian.

Di **AI Coach**, tekan **Enter** untuk mengirim atau **Ctrl+Shift+Enter** untuk menambahkan baris tanpa mengirim. Pada layar kecil tekan **+** untuk membuka editor multibaris.

Di **Pengaturan → Template Pesan**, tulis draf lalu tekan **Rapikan dengan AI**. Usulan ditampilkan terpisah; hanya **Gunakan usulan** yang mengubah isi editor dan hanya **Simpan template** yang menyimpan perubahan. Mode ini mengirim draf serta segmen, bukan database pelanggan. Saat offline, template tetap dapat diedit manual.

## Data & privasi

Database baru kosong, bukan data demo. Data disimpan dalam `localStorage` browser untuk origin yang sedang dipakai. Perangkat, profil browser, port dan domain berbeda tidak berbagi data. Gunakan perangkat tepercaya karena data lokal dan backup tidak terenkripsi. Mode privat atau menghapus data situs dapat menghilangkan database.

**Pengaturan → Export JSON** mencadangkan profil, template terpilih, customer, dan riwayat. **Import JSON** memvalidasi file dan meminta konfirmasi sebelum mengganti data lama. CSV adalah rekap untuk spreadsheet, bukan format restore. Saat pindah dari localhost ke domain produksi, pindahkan backup JSON secara manual. Nomor dan teks pesan diteruskan ke WhatsApp hanya saat sales membuka tautan pengiriman.

## PWA & deployment

```sh
npm test
npm run build
```

Publikasikan **isi `dist/`** ke static hosting dengan HTTPS. Konfigurasi Vercel ada di `vercel.json`; hubungkan `followup.agresidsemarang.com` lewat pengaturan domain dan DNS pemilik. Build tidak otomatis memublikasikan aplikasi.

Setelah kunjungan pertama selesai dan service worker aktif, aplikasi dapat dibuka offline. WhatsApp tetap membutuhkan koneksi untuk mengirim. Pada browser yang mendukung, pilih **Instal aplikasi** atau **Tambahkan ke Layar Utama**. Favicon, ikon Apple/PWA dan ikon maskable berasal dari logo yang diberikan.

Saat memperbarui aset, naikkan `RELEASE` di `sw.js`. Deploy seluruh aset bersama worker baru; tutup semua tab aplikasi lama untuk mengaktifkan versi baru. Pembaruan cache aplikasi tidak menghapus data customer.
