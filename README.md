# DataLab (versi statis) – Kelas Digital Informatika

Situs statis (HTML/CSS/JS) **tanpa server**, bisa dibuka langsung (`index.html`) atau dipasang di GitHub Pages.
Login, database, dan file berjalan di dalam browser (localStorage + IndexedDB).

**Penting:** data hanya ada di browser/perangkat yang dipakai — tidak dibagikan antar perangkat. Guru di laptop A tidak melihat siswa yang mendaftar di ponsel B.
Cocok untuk demo/penilaian/presentasi. Untuk kelas sungguhan yang dipakai banyak perangkat, gunakan versi Node.js (`datalab`).

## Akun demo (dibuat otomatis saat pertama dibuka)
- Guru: `guru` / `guru123`
- Siswa: `siswa1`…`siswa5` / `demo1234`
- Kelas contoh: kode `DEMO01`
Tombol **Reset data demo** di bagian bawah halaman mengembalikan semuanya.

## Memasang di GitHub Pages
1. Buat repository di github.com, lalu di folder ini: `git init`, `git add .`, `git commit -m "DataLab statis"`, `git branch -M main`, `git remote add origin https://github.com/USERNAME/REPO.git`, `git push -u origin main`.
2. Di repository: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: main, folder: / (root) → Save**.
3. Tunggu 1–2 menit; alamatnya `https://USERNAME.github.io/REPO/`.

## Struktur
`index.html` · `css/style.css` · `js/store.js` (database & "server" mini di browser) · `js/api.js` · `js/ui.js` (ikon, grafik, kalender) · `js/app.js` · `js/kelas.js` · `.nojekyll`

## Catatan keamanan
Karena berjalan sepenuhnya di browser, password hanya di-hash lokal (tidak aman untuk data sungguhan) dan siapa pun yang memakai browser yang sama dapat membuka data lewat DevTools. Jangan memakai password asli Anda.
