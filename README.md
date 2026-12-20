# Agres FollowUp

Aplikasi kerja sales AGRES.ID Semarang untuk follow-up personal via WhatsApp. MVP ini menggunakan HTML, CSS dan JavaScript modules, tanpa dependensi runtime, login, analytics, atau API server. Font, logo dan ikon dilayani dari aplikasi sendiri.

## Jalankan

Di Windows, klik dua kali **`Jalankan Agres FollowUp.cmd`**, lalu buka alamat yang tercetak di jendela terminal. Biarkan jendela itu terbuka selama memakai preview lokal.

Alternatif melalui terminal dengan Node.js 20 atau lebih baru, dari folder proyek:

```sh
npm run dev
```

Buka **http://localhost:4173**. Tidak perlu `npm install`. Port dapat diatur melalui variabel `PORT`. Gunakan server HTTP, bukan klik ganda `index.html`.

## Mulai memakai

1. Di **Pengaturan**, simpan nama sales dan toko. Target awal 10 customer/hari dan cutoff awal 15:00 WIB.
2. Klik **Tambah Customer**. Nomor `08…` atau `+62…` dinormalisasi; jadwal awal tiga hari setelah pembelian. Untuk follow-up sekarang, isi tanggal jatuh tempo hari ini.
3. Di **Hari Ini**, pilih template, lihat preview, lalu tekan **Kirim WA**. WA terbuka dengan draf; sales sendiri yang menekan kirim di WhatsApp. Kembali ke aplikasi dan konfirmasi (+14, +30, +90 hari atau selesai total). Membuka WA atau membatalkan tidak menambah progres.
4. Setelah cutoff, antrean tidak dihapus atau dimajukan tanggal aslinya: customer tetap diprioritaskan esok hari. Gunakan **Kirim Tetap** jika perlu. Semua hitungan harian menggunakan WIB meskipun perangkat di zona waktu lain.
5. Di **Database**, cari nama/produk/nomor atau gunakan filter. Klik customer untuk mengedit, melihat riwayat, atau menghapus dengan konfirmasi.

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
