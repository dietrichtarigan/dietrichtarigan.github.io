# dietrichtarigan.dev

Situs pribadi: React, Vite, Tailwind. Semua isinya ada di satu file, [`src/data/content.json`](src/data/content.json), dan bisa diubah dari HP lewat dashboard.

## Alur data

```
dashboard (/#admin)  ─┐
                      ├─► src/data/content.json ─► pemeriksaan saat build ─► situs
sesi AI / edit manual ─┘        (+ public/media)
```

- [`src/app/content/schema.ts`](src/app/content/schema.ts) menjelaskan setiap bagian dan kolomnya. Formulir dashboard, pemeriksaan isi, dan tipe TypeScript semuanya diturunkan dari file itu.
- Kalau `content.json` salah (kolom wajib kosong, link tidak dikenali, foto tidak ada), build berhenti dan menyebutkan entri mana yang salah. Situs yang sedang online tidak berubah.
- Bagian yang belum ada isinya, misalnya Photography, tidak tampil dan tidak ada di menu. Letaknya bisa dilihat di `/?draft`.
- Instruments dan Vibe coding mengambil isinya dari daftar proyek. Kategori proyek menentukan di bagian mana ia tampil.

## Mengubah isi lewat dashboard

1. Buka `https://dietrichtarigan.dev/#admin`.
2. Masuk dengan token GitHub: **Settings → Developer settings → Fine-grained tokens**, pilih hanya repo ini, izin **Contents: Read and write**, dan beri masa berlaku. Token hanya dikirim ke `api.github.com` dan dilupakan saat tab ditutup.
3. Pilih bagian, ubah atau tambah entri. Draft tersimpan otomatis di browser itu.
4. **Pratinjau** membuka situs dengan draft Anda (`/?draft`). Orang lain tidak melihatnya.
5. **Publikasikan** menyimpan teks dan foto dalam satu commit ke `main`, lalu situs dibangun ulang.

Hal yang perlu diketahui:

- **Catatan belum lengkap:** matikan "Tampilkan di situs". Entri boleh setengah jadi dan tidak ikut ke situs, tetapi setelah dipublikasikan tetap bisa dibaca di repo ini karena repo-nya publik.
- **Foto** dikecilkan (sisi terpanjang 2400 px, plus salinan 1280 px untuk HP) dan data lokasinya dihapus sebelum diunggah. Ketuk foto untuk memilih titik yang harus tetap terlihat saat dipotong. Di Photography foto tampil utuh, jadi titik itu tidak ada.
- **Lecture notes:** tempel link file dari Google Drive, Docs, atau Slides, dan link video dari Drive atau YouTube. Di Drive, pilih **Bagikan → Akses umum → Siapa saja yang memiliki link**. Dashboard memberi tahu kalau file itu belum bisa dibuka pengunjung. Link folder tidak bisa dipakai.
- **Proyek yang sedang dibangun:** pilih status "Sedang dibangun", lalu isi "Catatan perkembangan". Kalau tautannya ke repo GitHub publik, "Ambil dari commit GitHub" mengubah commit pilihan Anda menjadi catatan.
- **Diubah di dua tempat:** kalau `main` sudah berubah sejak Anda mulai mengedit, perubahannya digabung. Kalau kolom yang sama berubah di kedua sisi, dashboard menanyakan versi mana yang dipakai.

## Mengubah isi lewat sesi AI atau editor

Edit `src/data/content.json` langsung. Contoh catatan perkembangan, di dalam `updates` milik sebuah proyek:

```json
{ "id": "2026-12-12-voice", "date": "2026-12-12", "text": "Voice input works offline." }
```

- Setiap entri daftar punya `id` yang unik. Jangan ubah `id` yang sudah ada, karena penggabungan perubahan bergantung padanya.
- Tanggal: `YYYY-MM-DD` untuk catatan, `YYYY-MM` atau `YYYY` untuk periode. Waktu konser boleh memakai ketiganya.
- Foto disimpan di `public/media/` dan ditulis tanpa `public/`, misalnya `media/projects/kerr.png`. Foto yang ditaruh manual tidak dikecilkan dan data lokasinya tidak dihapus, jadi untuk foto dari kamera lebih aman lewat dashboard. `width`, `height`, dan `small` boleh kosong.
- Rekaman layar: simpan MP4 (H.264) di `public/media/`, lalu tambahkan `"video": "media/…/nama.mp4"` pada foto yang jadi gambar awalnya. Ini belum bisa lewat dashboard.
- Jalankan `npm run build` sebelum push. Kesalahan isi akan disebutkan satu per satu.

## Menambah kolom atau bagian baru

- Kolom baru: tambahkan di `SCHEMA`, lalu tampilkan di komponen bagiannya.
- Bagian baru: tambahkan di `SCHEMA`, buat satu komponen, lalu pasang di `App.tsx` dan `Navigation.tsx`. Kalau awalnya kosong, pakai `EmptySection`.
- Naikkan `CONTENT_VERSION` hanya kalau bentuk data lama tidak bisa dibaca lagi. Dashboard mengunci publikasi sampai `main` memakai versi yang sama.

Gambar dan rekaman simulasi di bagian riset skripsi masih diatur di `src/app/components/ResearchProjects.tsx`.

## Perintah

| Perintah | Fungsi |
| --- | --- |
| `npm install` | Memasang dependensi |
| `npm run dev` | Server pengembangan |
| `npm run check` | Pemeriksaan tipe |
| `npm run build` | Memeriksa isi dan membangun ke `dist` |
| `npm run preview` | Melihat hasil build dengan header keamanan yang sama seperti di Vercel |

## Deploy

Vercel membangun situs dari `main` untuk https://dietrichtarigan.dev. Header keamanan ada di [`vercel.json`](vercel.json). Domain baru untuk gambar, video, atau iframe harus didaftarkan di `Content-Security-Policy` di file itu.

Workflow GitHub Pages lama (`.github/workflows/deploy.yml`) masih ada dan ikut berjalan setiap push ke `main`.
