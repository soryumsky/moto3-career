# Moto3 Career Championship

Game simulasi karier Moto3 berbasis browser (HTML + CSS + JavaScript murni, tanpa instalasi).

## Cara main
Buka `index.html` di browser, pilih **NEW GAME**, isi nama, nomor motor, dan negara pembalap Anda.
Motor Anda dikendarai AI. Anda memantau balapan dan mengambil keputusan karier.

## Fitur
- Grid Moto3 2026: 19 pembalap asli (termasuk Veda Pratama #9 dan Hakim Danish #13) + pembalap Anda di tim terlemah (CIP Green Power).
- Balapan serentak: 20 motor di lintasan sekaligus. Kecepatan ditentukan rating pembalap (55%) dan rating tim (45%), ditambah form harian.
- Kualifikasi, grid start dengan 5 lampu start, duel, slipstream, salip-menyalip, kesalahan, dan crash.
- Kecepatan 1x / 2x / 4x / 8x, pause, dan lewati ke hasil.
- Live timing yang bergerak sesuai posisi (gap atau interval), panel pembalap Anda, dan komentar live.
- Efek khusus untuk pembalap Anda di lintasan dan di timing tower, plus mode kamera fokus.
- 15 sirkuit, klasemen pembalap dan tim, riwayat karier, auto-save di browser.
- Bursa transfer akhir musim: perpindahan pembalap AI, rookie baru, dan tawaran tim untuk Anda (terima atau tolak).

## Shortcut saat balapan
| Tombol | Fungsi |
|---|---|
| Spasi | Pause / lanjut |
| 1 / 2 / 3 / 4 | Kecepatan 1x / 2x / 4x / 8x |
| F | Fokus kamera ke pembalap Anda |

## Data
Nomor dan tim pembalap berasal dari entry list Moto3 2026 (provisional). Rating adalah perkiraan dan bisa diubah di `BASE_RIDERS` dan `BASE_TEAMS` dalam `script.js`.
