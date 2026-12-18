# Portofolio – Muhammad Rayyan Nafis

Website portofolio statis (HTML + CSS + JavaScript murni, tanpa build).

## Struktur
```
index.html      → isi halaman (Home, Tentang, Portofolio)
css/style.css   → semua tampilan
js/main.js      → bintang 3D, pindah halaman, tab, suara tombol
```

## Ganti foto
Buka `index.html`, cari tulisan `id="fotoProfil"`, lalu ganti isi `src="..."`.

**Cara 1 – foto di folder sendiri (paling aman, tidak kedaluwarsa)**
1. Buat folder `img/` lalu taruh fotonya, misalnya `img/foto-profil.jpg`.
2. Ubah menjadi `src="img/foto-profil.jpg"`.
3. Upload ulang ke GitHub, Vercel akan memperbarui otomatis.

**Cara 2 – link gambar langsung (misalnya Imgur)**
1. Buka foto di Imgur, klik kanan pada foto, pilih *Salin alamat gambar*.
2. Pastikan linknya berbentuk `https://i.imgur.com/xxxxxxx.jpg` (berakhiran `.jpg`/`.png`/`.webp`).
3. Tempel ke `src="..."`.

Link halaman atau album (misalnya `imgur.com/a/...`) tidak bisa dipakai.
Kalau foto gagal dimuat, otomatis tampil avatar "RN".

## Deploy ke Vercel
1. Upload semua isi folder ini ke repo GitHub (`index.html`, `css/`, `js/`).
2. Di Vercel: **Add New → Project → pilih repo** → Framework Preset: **Other** → **Deploy**.
   Tidak perlu build command dan output directory.

## Isi link Saluran WA & Sosmed
Di tab **Saluran WA** dan **Sosmed** (`index.html`), tiap tombol punya atribut `data-link` yang masih kosong. Isi dengan link lengkap (`https://...`):
```html
<a class="btn solid" data-link="https://whatsapp.com/channel/KODE-SALURAN-KAMU">Ikuti Saluran</a>
<a class="tile sr" data-link="https://instagram.com/username">...</a>
```
Kalau masih kosong, tombol menampilkan pesan "link belum diisi". GitHub sudah terisi.

## Tampilan
- **Mode hitam / putih**: tombol bulat setengah di pojok kanan bawah (pilihan tersimpan di browser).
- **Liquid glass**: semua tombol, bar, dan kartu. Di Chrome/Edge tetesan penanda punya efek pembiasan cahaya; di Safari/Firefox otomatis kaca blur biasa.
- **Tetesan liquid bisa diseret**: di navigasi atas dan bar tab Portofolio. Tidak bisa keluar dari bar, dan menempel ke tab terdekat saat dilepas.
- **Animasi scroll**: elemen muncul bertahap saat masuk layar, bintang melesat mengikuti scroll, parallax foto, garis progres di atas.

## Tombol & suara
- Suara klik dibuat dengan Web Audio (tanpa file audio). Tombol speaker di pojok kanan bawah untuk menyalakan/mematikan suara.
