# Road to MotoGP — Career

Game simulasi karier balap motor berbasis browser (HTML + CSS + JavaScript murni, tanpa instalasi).
Mulai dari **Moto3**, naik ke **Moto2**, kejar **MotoGP**, lalu tentukan sendiri kapan pensiun.

## Cara main
Buka `index.html` di browser, pilih **NEW GAME**, lalu isi nama, nomor motor, negara, dan usia pembalap Anda.
Motor Anda dikendarai AI. Anda memantau balapan dan mengambil keputusan karier: menerima atau menolak tawaran, dan kapan pensiun.

## Download ke HP (layar penuh)
Game ini bisa di-install seperti aplikasi (PWA), lalu dibuka dari ikon di layar utama: **layar penuh, otomatis landscape, dan bisa dimainkan offline**.
1. Buka game dari alamat web **https://** (misalnya GitHub Pages). File lokal (`file://`) tidak bisa di-install.
2. Di halaman utama tekan **📲 DOWNLOAD GAME**.
   - **Android (Chrome/Edge/Samsung Internet):** muncul dialog install, tekan **Instal**. Jika tidak muncul, buka menu ⋮ → *Instal aplikasi* / *Tambahkan ke Layar Utama*.
   - **iPhone/iPad (Safari):** tekan **Bagikan** → *Tambahkan ke Layar Utama*.
3. Tanpa install pun, tombol **⛶** di pojok kanan atas halaman utama membuat game tampil layar penuh (di browser yang mendukung).

Tampilan sudah disesuaikan untuk **HP dalam posisi landscape**: lintasan lebih besar, live timing lebih ramping, dan popup hasil bisa di-scroll.

## Fitur
- **3 kelas** dengan grid 2026 asli: Moto3 (20 pembalap, termasuk Veda Pratama #9 dan Hakim Danish #13), Moto2 (28), MotoGP (22). Ketiga kelas berjalan bersamaan setiap musim.
- **Balapan serentak**: semua motor di lintasan sekaligus. Kecepatan ditentukan rating pembalap (55%) dan rating tim (45%), ditambah form harian. Ada duel, slipstream, salip-menyalip, kesalahan, dan crash.
- **Strategi balapan**: pilih sebelum start dan ganti kapan saja selama balapan. Setiap strategi punya keuntungan dan konsekuensi:
  | Strategi | Keuntungan | Konsekuensi |
  |---|---|---|
  | 🛡️ Aman | Risiko crash sangat kecil, jarang salah | Lebih lambat, sulit menyalip, mudah disalip |
  | 🛞 Jaga Ban | Ban hampir tidak aus, simpan untuk serangan akhir | Sedikit lebih lambat, paling mudah disalip |
  | ⚖️ Normal | Seimbang, ban cukup sampai finis | Tidak ada keunggulan khusus |
  | 🔥 Agresif | Jauh lebih cepat, mudah menyalip, sulit disalip | Ban habis sebelum finis jika dipakai terus, risiko crash 2× lipat |

  Pembalap AI juga memakai ban dan strategi. Tiap pembalap punya karakter (sabar sampai agresif) dan bereaksi pada situasi: menyerang di lap akhir, mengamankan keunggulan, atau menjaga ban yang mulai habis. Strategi mereka terlihat sebagai ikon di live timing (⚠️ = ban di bawah 30%).
  Ban di bawah 30% kehilangan grip (makin lambat dan makin sering melebar). Kuncinya adalah **kapan** memakai tiap strategi, misalnya jaga ban dulu lalu agresif di lap-lap akhir.
- **15 sirkuit dengan ciri khas masing-masing**: bentuk lintasan berbeda (termasuk Motegi berbentuk angka 8 dengan jembatan), suasana berbeda (gurun malam Losail, laut di Mandalika, Misano & Phillip Island, hutan Sachsenring, landasan pesawat Silverstone), serta karakter balap sendiri: **keausan ban** dan **kemudahan menyalip**. Karakter sirkuit tampil di popup kualifikasi. Bentuk lintasan adalah desain fiktif, bukan peta asli.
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
| Q / W / E / R | Strategi Aman / Jaga Ban / Normal / Agresif |

## Struktur file
| File | Isi |
|---|---|
| `data.js` | Tim, pembalap, kalender, dan bank nama rookie |
| `script.js` | Mesin balapan: lintasan, simulasi, live timing |
| `career.js` | Karier: kelas, klasemen, akhir musim, transfer, pensiun |
| `style.css`, `race.css` | Tampilan (termasuk tata letak HP landscape) |
| `pwa.js`, `sw.js`, `manifest.webmanifest`, `icons/` | Download/install ke layar utama, layar penuh, offline |

## Data
Nomor dan tim pembalap berasal dari entry list 2026 (provisional). Rating dan tahun lahir adalah perkiraan, dan bisa diubah di `data.js`.
