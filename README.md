# Road to MotoGP — Career

Game simulasi karier balap motor berbasis browser (HTML + CSS + JavaScript murni, tanpa instalasi).
Mulai dari **Moto3**, naik ke **Moto2**, kejar **MotoGP**, lalu tentukan sendiri kapan pensiun.

## Cara main
Buka `index.html` di browser, pilih **NEW GAME**, lalu pilih mode:
- **🏍️ Karier**: isi nama, nomor motor, negara, dan usia pembalap Anda. Motor Anda dikendarai AI. Anda memilih strategi balapan dan mengambil keputusan karier: menerima atau menolak tawaran, dan kapan pensiun.
- **📺 Menonton**: tanpa pembalap sendiri. Sebelum tiap sirkuit, pilih ingin menonton **MotoGP, Moto2 atau Moto3**. Kelas lain tetap dihitung di latar belakang, jadi klasemen, juara dunia, transfer, dan promosi tetap berjalan.

## Download ke HP (layar penuh)
Game ini bisa di-install seperti aplikasi (PWA), lalu dibuka dari ikon di layar utama: **layar penuh, otomatis landscape, dan bisa dimainkan offline**.
1. Buka game dari alamat web **https://** (misalnya GitHub Pages). File lokal (`file://`) tidak bisa di-install.
2. Di halaman utama tekan **📲 DOWNLOAD GAME**.
   - **Android (Chrome/Edge/Samsung Internet):** muncul dialog install, tekan **Instal**. Jika tidak muncul, buka menu ⋮ → *Instal aplikasi* / *Tambahkan ke Layar Utama*.
   - **iPhone/iPad (Safari):** tekan **Bagikan** → *Tambahkan ke Layar Utama*.
3. Tanpa install pun, tombol **⛶** di pojok kanan atas halaman utama membuat game tampil layar penuh (di browser yang mendukung).

Tampilan sudah disesuaikan untuk **HP dalam posisi landscape**: lintasan lebih besar, live timing lebih ramping, dan popup hasil bisa di-scroll.

## Fitur
- **3 kelas** dengan grid 2026 asli: Moto3 (13 tim, 26 pembalap, termasuk Veda Pratama #9, Hakim Danish #13 dan Arbi Aditama #93), Moto2 (14 tim, 28 pembalap), MotoGP (11 tim, 22 pembalap). Ketiga kelas berjalan bersamaan setiap musim.
- **Balapan serentak**: semua motor di lintasan sekaligus. Kecepatan ditentukan skill pembalap dan rating motor, dengan bobot berbeda tiap kelas, ditambah form harian:
  | Kelas | Skill pembalap | Motor/tim |
  |---|---|---|
  | Moto3 | 75% | 25% |
  | Moto2 | 68% | 32% |
  | MotoGP | 60% | 40% |

  Pembalap jago tetap bisa juara dengan motor menengah, sementara pembalap jago di motor terbaik tetap paling diunggulkan. Ada duel, slipstream, salip-menyalip, kesalahan, dan crash.
- **Strategi balapan**: pilih sebelum start dan ganti kapan saja selama balapan. Setiap strategi punya keuntungan dan konsekuensi:
  | Strategi | Keuntungan | Konsekuensi |
  |---|---|---|
  | 🛡️ Aman | Risiko crash sangat kecil, jarang salah | Lebih lambat, sulit menyalip, mudah disalip |
  | 🛞 Jaga Ban | Ban hampir tidak aus, simpan untuk serangan akhir | Sedikit lebih lambat, paling mudah disalip |
  | ⚖️ Normal | Seimbang, ban cukup sampai finis | Tidak ada keunggulan khusus |
  | 🔥 Agresif | Jauh lebih cepat, mudah menyalip, sulit disalip | Ban habis sebelum finis jika dipakai terus, risiko crash 2× lipat |

  Pembalap AI juga memakai ban dan strategi. Tiap pembalap punya karakter (sabar sampai agresif) dan bereaksi pada situasi: menyerang di lap akhir, mengamankan keunggulan, atau menjaga ban yang mulai habis. Strategi mereka terlihat sebagai ikon di live timing (⚠️ = ban di bawah 30%).
  Ban di bawah 30% kehilangan grip (makin lambat dan makin sering melebar). Kuncinya adalah **kapan** memakai tiap strategi, misalnya jaga ban dulu lalu agresif di lap-lap akhir.
- **Kalender 2026: 22 seri** dengan urutan asli, dari Buriram sampai Valencia (termasuk Goiânia, Balaton Park, Brno, Red Bull Ring, Sepang dan Portimão). Tiap sirkuit punya ciri khas: bentuk lintasan berbeda (misalnya Motegi berbentuk angka 8 dengan jembatan, Red Bull Ring berbentuk segitiga, Balaton Park berbentuk lolipop, Portimão berbentuk petir), suasana berbeda (gurun malam Losail, laut di Mandalika, Misano & Phillip Island, hutan Sachsenring, landasan pesawat Silverstone), serta karakter balap sendiri: **keausan ban** dan **kemudahan menyalip**. Karakter sirkuit tampil di popup kualifikasi. Bentuk lintasan adalah desain fiktif, bukan peta asli.
- **Panjang balapan**: Pendek (6 lap), Normal (10), Panjang (15), atau **Penuh**: jumlah lap asli per sirkuit dan per kelas (perkiraan, sekitar 14–30 lap; MotoGP paling panjang). Mode Penuh bisa memakan waktu 30–40 menit per balapan di kecepatan 1x.
- **Sesi kualifikasi yang bisa ditonton** untuk Moto3, Moto2 atau MotoGP, di mode karier maupun menonton. Pembalap keluar pit bergiliran: 1 out lap, 2 lap cepat, lalu kembali ke pit. Live timing diurutkan dari waktu terbaik, dengan pole sementara, lap yang rusak, dan crash. Hasilnya menjadi grid balapan. Kelas yang kualifikasinya tidak ditonton disimulasikan otomatis.
- 5 lampu start, kecepatan 1x / 2x / 4x / 8x, pause, dan lewati ke hasil.
- **Atribut pembalap**: pengereman, menikung, menyalip, manajemen ban, dan trek basah. Pengaruhnya tergantung karakter sirkuit (banyak lurus atau berliku, pengereman keras atau tikungan mengalir). Di mode karier Anda mendapat **poin latihan** tiap akhir musim (🏋️ LATIHAN) dan memilih **setelan motor** sebelum balapan: ⚡ Top speed, ⚖️ Seimbang, atau 🌀 Handling. Tim AI memilih setelannya sendiri.
- **Cuaca**: tiap sirkuit punya peluang hujan sendiri. Balapan bisa kering, basah, hujan turun di tengah balapan, atau trek mengering. Saat cuaca berubah, bendera putih dikibarkan (**flag-to-flag**): pembalap masuk pit dan ganti motor (ban slick ↔ ban hujan). Di mode karier gunakan tombol **🔧 Pit**. Ada efek hujan, trek basah, suara hujan, dan prakiraan cuaca di layar klasemen.
- **Cedera & pembalap pengganti**: crash bisa membuat pembalap absen 1–6 ronde dan digantikan pembalap tes. Bila Anda cedera, lewati ronde atau tonton kelas Anda tanpa Anda.
- **Rival & head-to-head**: di mode karier Anda punya rival tiap musim (ditandai ⚔️ di live timing). Layar klasemen menampilkan perebutan gelar, dan profil pembalap bisa dibandingkan head-to-head dengan pembalap lain.
- **Kontrak multi-tahun**: tim hanya bisa merekrut pembalap yang kontraknya habis, kecuali promosi kelas lewat klausul pelepasan untuk pembalap 3 besar. Tawaran untuk Anda mencantumkan lama kontrak, dan tim Anda menawarkan perpanjangan.
- **🏛️ Rekor & Hall of Fame**: rekor lap balapan & kualifikasi per sirkuit dan kelas, statistik sepanjang masa (gelar, kemenangan, podium, pole, poin, start), dan Hall of Fame bagi pembalap pensiun dengan gelar atau ≥ 10 kemenangan.
- **🎯 Target tim & 🏅 pencapaian** (khusus mode karier): 3 target tiap musim (tiap target tercapai = +1 poin latihan) dan 21 pencapaian, seperti hattrick, comeback, raja hujan, dan triple crown.
- **Pit lane & garasi tim**: jalur pit tampil di sebelah lurus start/finis, lengkap dengan garasi berwarna tiap tim. Di kualifikasi pembalap menunggu di garasi timnya, keluar lewat pit lane, lalu kembali ke garasi setelah lap cepatnya. Saat flag-to-flag di balapan, pembalap masuk pit lane menuju garasi timnya untuk ganti motor.
- **Rombongan rapi di lintasan**: motor mengikuti racing line (masuk ke sisi dalam tikungan) dan tidak saling tumpuk. Dalam rombongan, motor berbaris satu-satu atau berdampingan, maksimal dua, seperti di siaran MotoGP. Ini hanya tampilan; jarak dan waktu tetap dari simulasi.
- **Label pembalap yang diikuti**: saat kamera fokus ke satu pembalap, kotak info kecil mengikuti motornya di lintasan. Isinya posisi, nomor, bendera, nama, jarak ke depan/belakang, strategi, dan ban; di kualifikasi isinya status sesi dan waktu terbaik.
- **Bendera negara**: bendera kecil tampil di samping kode negara pembalap (klasemen, hasil, profil). Di mode karier, negara dipilih dari daftar bendera.
- **🎬 Replay momen penting**: start, crash, pergantian pimpinan, duel podium, hujan turun, dan kemenangan bisa diputar ulang dalam gerak lambat dari layar hasil.
- Live timing yang bergerak sesuai posisi, komentar live, dan **ikuti pembalap**: pilih pembalap mana pun di menu 🎯 atau ketuk namanya di live timing. Kamera mengikuti pembalap itu, dan panel bawah menampilkan posisi, lawan di depan/belakang, strategi, dan kondisi bannya.
- **Umur & perkembangan**: skill naik di usia muda, stabil di usia puncak, dan menurun setelah 31 tahun.
- **Akhir musim**:
  - Pembalap tua pensiun, pembalap terburuk bisa kehilangan kursi.
  - **Rekrutmen berdasarkan nilai pasar**, bukan hanya posisi akhir. Nilai = skill pembalap + potensi usia (muda lebih dicari) + hasil musim ini.
  - Promosi berantai: Moto2 → MotoGP, lalu Moto3 → Moto2. Kursi tim terkuat diberikan ke pembalap ber-nilai tertinggi.
  - Talenta kelas bawah yang skill-nya sudah setara kelas atas bisa membuat tim kelas atas melepas pembalap terlemahnya.
  - Bursa transfer: tim kuat merekrut pembalap ber-nilai tinggi dari tim yang lebih lemah. Pembalap berbakat di motor lemah tidak lagi terlewat.
  - Rookie baru (nama fiktif per negara) mengisi kursi kosong. Sesekali muncul *wonderkid* yang langsung kompetitif.
  - Rating motor berubah tiap musim, tapi perlahan kembali ke rata-rata sehingga jarak antar tim tidak terus melebar.
- **Tawaran untuk Anda**: tim lebih kuat di kelas yang sama, atau tawaran **naik kelas**. Tawaran juga datang bila skill Anda tinggi meski hasil Anda kurang karena motor lemah. Anda bisa menerima atau menolak.
- **Pensiun**: kapan saja di akhir musim (wajib di usia 40), lalu tampil ringkasan karier berisi gelar, kemenangan, podium, pole, dan rekap tiap musim.
- Klasemen pembalap dan tim untuk ketiga kelas, riwayat karier, dan auto-save di browser.
- **Grafik posisi per lap** di layar hasil balapan (tab 📈): garis tiap pembalap dari posisi start sampai finis, berwarna sesuai tim. Ketuk garis atau nama untuk menyorot pembalap; ✕ menandai crash.
- **Musik & suara**: musik latar elektronik, dan saat balapan **suara motor** pembalap yang diikuti kamera: putaran mesin naik di lurus dengan perpindahan gigi, turun gigi dengan hentakan gas sebelum tikungan, dan suara rombongan motor di sekitarnya. Karakter mesin beda tiap kelas (Moto3 melengking, MotoGP berat dan bergemuruh). Ada juga efek lampu start, menyalip, crash, lap terakhir, finis, dan sorak penonton. Semua suara dibuat langsung oleh browser (Web Audio), tanpa file audio, jadi tetap jalan offline. Atur di halaman utama (🎵 Musik / 🔊 Efek suara) atau tombol 🔊 saat balapan. Di iPhone, matikan mode senyap (silent) agar suara terdengar.
- **Profil pembalap**: klik nama pembalap mana pun (klasemen, hasil balapan, kualifikasi, riwayat juara) untuk melihat riwayat kariernya: total start, kemenangan, podium, pole, poin, gelar, dan rekap per musim (kelas, tim, posisi akhir, rating).

## Shortcut saat balapan
| Tombol | Fungsi |
|---|---|
| Spasi | Pause / lanjut |
| 1 / 2 / 3 / 4 | Kecepatan 1x / 2x / 4x / 8x |
| F | Ikuti pembalap (pemain/terakhir dipilih) / kamera penuh |
| Q / W / E / R | Strategi Aman / Jaga Ban / Normal / Agresif |
| P | Masuk pit ganti motor (saat cuaca berubah) |
| M | Matikan / nyalakan semua suara |

## Struktur file
| File | Isi |
|---|---|
| `data.js` | Tim, pembalap, kalender, dan bank nama rookie |
| `script.js` | Mesin balapan: lintasan, simulasi, live timing |
| `career.js` | Karier: kelas, klasemen, akhir musim, transfer, pensiun |
| `audio.js` | Musik latar, suara motor, suara hujan, dan efek suara (Web Audio, tanpa file audio) |
| `quali.js` | Sesi kualifikasi yang bisa ditonton |
| `weather.js` | Cuaca, trek basah, dan pit flag-to-flag |
| `pitlane.js` | Pit lane, garasi tim, dan gerak pembalap di pit |
| `flags.js` | Bendera negara & pemilih negara |
| `layout.js` | Tata letak motor di lintasan (racing line, anti-tumpuk) & label pembalap yang diikuti |
| `records.js` | Rekor lap, statistik sepanjang masa, dan Hall of Fame |
| `goals.js` | Target tim & pencapaian (mode karier) |
| `replay.js` | Rekaman balapan & replay momen penting |
| `style.css`, `race.css` | Tampilan (termasuk tata letak HP landscape) |
| `pwa.js`, `sw.js`, `manifest.webmanifest`, `icons/` | Download/install ke layar utama, layar penuh, offline |

## Data
Nomor dan tim pembalap berasal dari entry list 2026 (provisional). Rating dan tahun lahir adalah perkiraan, dan bisa diubah di `data.js`.
