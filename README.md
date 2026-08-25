
# Personal Website

Website ini dibangun dengan React + Vite dan sudah disiapkan untuk deploy otomatis ke GitHub Pages.

## Jalankan Lokal

1. Install dependency:
   - `npm install`
2. Jalankan development server:
   - `npm run dev`
3. Build production:
   - `npm run build`
4. Preview hasil build:
   - `npm run preview`

## Deploy ke GitHub Pages

Workflow deploy sudah tersedia di `.github/workflows/deploy.yml` dan akan otomatis jalan saat push ke branch `main`.

### 1) Pastikan pengaturan repository

1. Buka repository di GitHub.
2. Masuk ke **Settings** > **Pages**.
3. Pada **Source**, pilih **GitHub Actions**.

### 2) Push ke branch main

Setiap push ke `main` akan:

1. Install dependency.
2. Build project Vite.
3. Upload artifact `dist`.
4. Deploy ke GitHub Pages.

### 3) Cek hasil deploy

1. Buka tab **Actions** dan tunggu workflow `Deploy to GitHub Pages` sukses.
2. URL website akan muncul di environment `github-pages` pada job deploy.

## Catatan Base URL

Konfigurasi Vite sudah otomatis menangani base path GitHub Pages:

1. Repo user/org site (contoh: `username.github.io`) akan memakai `/`.
2. Repo project site (contoh: `my-portfolio`) akan memakai `/my-portfolio/` saat build di GitHub Actions.
3. Kamu juga bisa override manual pakai env `VITE_BASE_PATH` bila diperlukan.

## Dashboard Kontrol Konten (`/#admin`)

Semua teks di halaman (Hero, About, Minat Riset, Pengalaman, Skills, Coursework,
Catatan Pribadi, Kontak, identitas situs) sekarang bersumber dari satu file:
[`src/data/content.json`](src/data/content.json). Ada dashboard editor bawaan
yang bisa dipakai langsung dari browser, tanpa perlu buka kode, dan tetap
tersimpan permanen lewat commit ke GitHub — cocok dipakai dari hosting GitHub
Pages sekalipun karena tidak butuh server sendiri.

### Cara pakai

1. Buka `https://<domain-situs-kamu>/admin` (atau `/#admin` — keduanya jalan; `/admin` otomatis dialihkan ke `/#admin` lewat `public/404.html`, karena GitHub Pages adalah hosting statis tanpa routing server).
2. Login dengan **GitHub Personal Access Token**:
   - Buat di GitHub → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens**.
   - Batasi **Repository access** hanya ke repo `dietrichtarigan.github.io` ini.
   - Beri permission **Contents: Read and write**.
   - Beri masa berlaku (expiration) secukupnya, lalu generate & salin tokennya.
3. Tempel token di form login. Token hanya disimpan di `sessionStorage` browser (hilang saat tab ditutup), tidak pernah dikirim ke server lain selain `api.github.com`.
4. Edit field yang diinginkan — perubahan langsung terlihat sebagai draft lokal (tersimpan di `localStorage`, tab pratinjau `Lihat pratinjau ↗` akan menampilkannya).
5. Klik **Publikasikan ke GitHub** untuk commit permanen ke `src/data/content.json` di branch `main`. GitHub Actions otomatis build & deploy ulang (±1–2 menit).

Bagian galeri proyek (foto/video di section Projects & Research) masih diedit
lewat kode (`src/app/components/Projects.tsx` dan `ResearchProjects.tsx`)
karena melibatkan berkas media, bukan teks — dashboard ini fokus untuk konten
tekstual yang paling sering di-update.

⚠️ Jangan bagikan token ke siapa pun, dan jangan login dari perangkat/browser publik yang tidak kamu percaya.
