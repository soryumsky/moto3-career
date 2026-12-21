# Road to MotoGP — Career

Game simulasi karier balap motor berbasis browser (HTML + CSS + JavaScript murni, tanpa instalasi).
Mulai dari **Moto3**, naik ke **Moto2**, kejar **MotoGP**, lalu tentukan sendiri kapan pensiun.

## Cara main
Buka `index.html` di browser, pilih **NEW GAME**, lalu isi nama, nomor motor, negara, dan usia pembalap Anda.
Motor Anda dikendarai AI. Anda memantau balapan dan mengambil keputusan karier: menerima atau menolak tawaran, dan kapan pensiun.

## Fitur
- **3 kelas** dengan grid 2026 asli: Moto3 (20 pembalap, termasuk Veda Pratama #9 dan Hakim Danish #13), Moto2 (28), MotoGP (22). Ketiga kelas berjalan bersamaan setiap musim.
- **Balapan serentak**: semua motor di lintasan sekaligus. Kecepatan ditentukan rating pembalap (55%) dan rating tim (45%), ditambah form harian. Ada duel, slipstream, salip-menyalip, kesalahan, dan crash.
- Kualifikasi, 5 lampu start, kecepatan 1x / 2x / 4x / 8x, pause, dan lewati ke hasil.
- Live timing yang bergerak sesuai posisi, panel pembalap Anda, komentar live, dan kamera fokus.
- **Umur & perkembangan**: skill naik di usia muda, stabil di usia puncak, dan menurun setelah 31 tahun.
- **Akhir musim**:
  - Pembalap tua pensiun, pembalap terburuk bisa kehilangan kursi.
  - Promosi berantai: Moto2 → MotoGP, lalu Moto3 → Moto2.
  - Rookie baru (nama fiktif per negara) mengisi kursi kosong.
  - Transfer antar tim dalam satu kelas.
- **Tawaran untuk Anda**: tim lebih kuat di kelas yang sama, atau tawaran **naik kelas**. Anda bisa menerima atau menolak.
- **Pensiun**: kapan saja di akhir musim (wajib di usia 40), lalu tampil ringkasan karier berisi gelar, kemenangan, podium, pole, dan rekap tiap musim.
- Klasemen pembalap dan tim untuk ketiga kelas, riwayat karier, dan auto-save di browser.

## Shortcut saat balapan
| Tombol | Fungsi |
|---|---|
| Spasi | Pause / lanjut |
| 1 / 2 / 3 / 4 | Kecepatan 1x / 2x / 4x / 8x |
| F | Fokus kamera ke pembalap Anda |

## Struktur file
| File | Isi |
|---|---|
| `data.js` | Tim, pembalap, kalender, dan bank nama rookie |
| `script.js` | Mesin balapan: lintasan, simulasi, live timing |
| `career.js` | Karier: kelas, klasemen, akhir musim, transfer, pensiun |
| `style.css`, `race.css` | Tampilan |

## Data
Nomor dan tim pembalap berasal dari entry list 2026 (provisional). Rating dan tahun lahir adalah perkiraan, dan bisa diubah di `data.js`.
