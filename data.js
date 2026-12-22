/**
 * ════════════════════════════════════════════════════════
 *  DATA — grid 2026 untuk Moto3, Moto2, MotoGP
 *  Nomor & tim: entry list resmi (provisional) 2026.
 *  rating / skill (0–100) dan tahun lahir: perkiraan.
 * ════════════════════════════════════════════════════════
 */
'use strict';

const START_YEAR = 2027;
const CLASS_IDS = ['moto3', 'moto2', 'motogp'];
// skillW = bobot kemampuan pembalap dalam performa (sisanya = bobot motor/tim).
// Moto3: motor hampir setara, skill paling menentukan. MotoGP: motor dan skill sama-sama penting.
const CLASSES = {
  moto3:  { id: 'moto3',  label: 'Moto3',  lapFactor: 1.000, color: '#2ec4b6', next: 'moto2',  skillW: 0.75 },
  moto2:  { id: 'moto2',  label: 'Moto2',  lapFactor: 0.945, color: '#3a86ff', next: 'motogp', skillW: 0.68 },
  motogp: { id: 'motogp', label: 'MotoGP', lapFactor: 0.885, color: '#e8b400', next: null,     skillW: 0.60 },
};

// ── TEAMS ── (id unik lintas kelas)
const BASE_TEAMS = {
  moto3: [
    { id: 'm3-aspar',   name: 'CFMOTO Aspar Team',             short: 'ASPAR',   bike: 'KTM',   color: '#00B4D8', rating: 92 },
    { id: 'm3-ajo',     name: 'Red Bull KTM Ajo',              short: 'AJO',     bike: 'KTM',   color: '#FF6A13', rating: 90 },
    { id: 'm3-intact',  name: 'Liqui Moly Dynavolt Intact GP', short: 'INTACT',  bike: 'KTM',   color: '#E5383B', rating: 87 },
    { id: 'm3-leopard', name: 'Leopard Racing',                short: 'LEOPARD', bike: 'Honda', color: '#3A86FF', rating: 85 },
    { id: 'm3-tech3',   name: 'Red Bull KTM Tech3',            short: 'TECH3',   bike: 'KTM',   color: '#9D4EDD', rating: 82 },
    { id: 'm3-levelup', name: 'LEVEL UP - MTA',                short: 'MTA',     bike: 'KTM',   color: '#FF4D9D', rating: 79 },
    { id: 'm3-mt',      name: 'FRINSA - MT Helmets - MSI',     short: 'MT',      bike: 'KTM',   color: '#FFD60A', rating: 78 },
    { id: 'm3-asia',    name: 'Honda Team Asia',               short: 'ASIA',    bike: 'Honda', color: '#EDEDED', rating: 77 },
    { id: 'm3-gryd',    name: 'GRYD - MLav Racing',            short: 'GRYD',    bike: 'Honda', color: '#8AC926', rating: 75 },
    { id: 'm3-cip',     name: 'CIP Green Power',               short: 'CIP',     bike: 'KTM',   color: '#2A9D8F', rating: 72 },
  ],
  moto2: [
    { id: 'm2-ajo',       name: 'Red Bull KTM Ajo',               short: 'AJO',      bike: 'Kalex',      color: '#FF6A13', rating: 90 },
    { id: 'm2-aspar',     name: 'CFMOTO Aspar Team',              short: 'ASPAR',    bike: 'Kalex',      color: '#00B4D8', rating: 89 },
    { id: 'm2-intact',    name: 'LIQUI MOLY Dynavolt Intact GP',  short: 'INTACT',   bike: 'Kalex',      color: '#E5383B', rating: 88 },
    { id: 'm2-vds',       name: 'ELF Marc VDS Racing Team',       short: 'VDS',      bike: 'Boscoscuro', color: '#F1F1F1', rating: 88 },
    { id: 'm2-italtrans', name: 'Italtrans Racing Team',          short: 'ITALTRANS',bike: 'Kalex',      color: '#4361EE', rating: 84 },
    { id: 'm2-american',  name: 'OnlyFans American Racing Team',  short: 'AMERICAN', bike: 'Kalex',      color: '#4CC9F0', rating: 84 },
    { id: 'm2-gresini',   name: 'ITALJET Gresini Moto2',          short: 'GRESINI',  bike: 'Kalex',      color: '#90E0EF', rating: 83 },
    { id: 'm2-speedrs',   name: 'SpeedRS Team',                   short: 'SPEEDRS',  bike: 'Boscoscuro', color: '#F94144', rating: 82 },
    { id: 'm2-fantic',    name: 'REDS Fantic Racing',             short: 'FANTIC',   bike: 'Kalex',      color: '#C1121F', rating: 82 },
    { id: 'm2-msi',       name: 'QJMOTOR - FRINSA - MSI',         short: 'MSI',      bike: 'Kalex',      color: '#FFD60A', rating: 80 },
    { id: 'm2-pramac',    name: 'BLU CRU Pramac Yamaha Moto2',    short: 'PRAMAC',   bike: 'Boscoscuro', color: '#7B2CBF', rating: 79 },
    { id: 'm2-asia',      name: 'Idemitsu Honda Team Asia',       short: 'ASIA',     bike: 'Kalex',      color: '#FF8FA3', rating: 77 },
    { id: 'm2-rw',        name: 'Momoven Idrofoglia RW Racing',   short: 'RW',       bike: 'Kalex',      color: '#F77F00', rating: 76 },
    { id: 'm2-forward',   name: 'Forward Factory Team',           short: 'FORWARD',  bike: 'Forward',    color: '#8AC926', rating: 74 },
  ],
  motogp: [
    { id: 'gp-ducati',     name: 'Ducati Lenovo Team',                short: 'DUCATI',    bike: 'Ducati',  color: '#D90429', rating: 93 },
    { id: 'gp-aprilia',    name: 'Aprilia Racing',                    short: 'APRILIA',   bike: 'Aprilia', color: '#6A4C93', rating: 90 },
    { id: 'gp-gresini',    name: 'BK8 Gresini Racing MotoGP',         short: 'GRESINI',   bike: 'Ducati',  color: '#4CC9F0', rating: 88 },
    { id: 'gp-ktm',        name: 'Red Bull KTM Factory Racing',       short: 'KTM',       bike: 'KTM',     color: '#FF6A13', rating: 88 },
    { id: 'gp-vr46',       name: 'Pertamina Enduro VR46 Racing Team', short: 'VR46',      bike: 'Ducati',  color: '#FFD60A', rating: 87 },
    { id: 'gp-trackhouse', name: 'Trackhouse MotoGP Team',            short: 'TRACKHOUSE',bike: 'Aprilia', color: '#3A86FF', rating: 85 },
    { id: 'gp-tech3',      name: 'Red Bull KTM Tech3',                short: 'TECH3',     bike: 'KTM',     color: '#9D4EDD', rating: 84 },
    { id: 'gp-honda',      name: 'Honda HRC Castrol',                 short: 'HRC',       bike: 'Honda',   color: '#F25C54', rating: 84 },
    { id: 'gp-yamaha',     name: 'Monster Energy Yamaha MotoGP',      short: 'YAMAHA',    bike: 'Yamaha',  color: '#1E6BFF', rating: 83 },
    { id: 'gp-lcr',        name: 'Castrol Honda LCR',                 short: 'LCR',       bike: 'Honda',   color: '#EDEDED', rating: 81 },
    { id: 'gp-pramac',     name: 'Prima Pramac Yamaha MotoGP',        short: 'PRAMAC',    bike: 'Yamaha',  color: '#B5179E', rating: 80 },
  ],
};

// ── RIDERS ──  [nama, nomor, negara, skill, teamId, tahunLahir, protected?]
const BASE_RIDERS = {
  moto3: [
    ['Máximo Quiles', 28, 'SPA', 91, 'm3-aspar', 2007], ['Marco Morelli', 97, 'ARG', 81, 'm3-aspar', 2006],
    ['Álvaro Carpe', 83, 'SPA', 85, 'm3-ajo', 2007], ['Brian Uriarte', 51, 'SPA', 84, 'm3-ajo', 2006],
    ['David Almansa', 22, 'SPA', 87, 'm3-intact', 2007], ['David Muñoz', 64, 'SPA', 79, 'm3-intact', 2006],
    ['Adrián Fernández', 31, 'SPA', 83, 'm3-leopard', 2004], ['Guido Pini', 94, 'ITA', 77, 'm3-leopard', 2005],
    ['Valentín Perrone', 73, 'ARG', 79, 'm3-tech3', 2007], ['Rico Salmela', 27, 'FIN', 79, 'm3-tech3', 2007],
    ['Matteo Bertelle', 18, 'ITA', 77, 'm3-levelup', 2004], ['Joel Esteban', 78, 'SPA', 76, 'm3-levelup', 2005],
    ['Hakim Danish', 13, 'MAL', 80, 'm3-mt', 2007, true], ['Ryusei Yamanaka', 6, 'JPN', 72, 'm3-mt', 2001],
    ['Veda Pratama', 9, 'INA', 81, 'm3-asia', 2008, true], ['Zen Mitani', 32, 'JPN', 70, 'm3-asia', 2007],
    ['Joel Kelso', 66, 'AUS', 76, 'm3-gryd', 2003], ["Eddie O'Shea", 8, 'GBR', 74, 'm3-gryd', 2006],
    ['Adrián Cruces', 11, 'SPA', 75, 'm3-cip', 2007],
  ],
  moto2: [
    ['Collin Veijer', 95, 'NED', 84, 'm2-ajo', 2005], ['José Antonio Rueda', 98, 'SPA', 85, 'm2-ajo', 2006],
    ['David Alonso', 80, 'COL', 86, 'm2-aspar', 2006], ['Daniel Holgado', 96, 'SPA', 82, 'm2-aspar', 2005],
    ['Manuel González', 18, 'SPA', 86, 'm2-intact', 2002], ['Senna Agius', 81, 'AUS', 83, 'm2-intact', 2005],
    ['Arón Canet', 44, 'SPA', 85, 'm2-vds', 2000], ['Deniz Öncü', 53, 'TUR', 80, 'm2-vds', 2003],
    ['Adrián Huertas', 99, 'SPA', 81, 'm2-italtrans', 2003], ['Daniel Muñoz', 17, 'SPA', 79, 'm2-italtrans', 2004],
    ['Joe Roberts', 16, 'USA', 82, 'm2-american', 1997], ['Filip Salač', 12, 'CZE', 79, 'm2-american', 2001],
    ['Sergio García', 3, 'SPA', 81, 'm2-gresini', 2003], ['Alonso López', 21, 'SPA', 82, 'm2-gresini', 2001],
    ['Celestino Vietti', 13, 'ITA', 81, 'm2-speedrs', 2001], ['Luca Lunetta', 32, 'ITA', 78, 'm2-speedrs', 2006],
    ['Barry Baltus', 7, 'BEL', 80, 'm2-fantic', 2004], ['Tony Arbolino', 14, 'ITA', 80, 'm2-fantic', 2000],
    ['Iván Ortolá', 4, 'SPA', 80, 'm2-msi', 2004], ['Ángel Piqueras', 36, 'SPA', 80, 'm2-msi', 2007],
    ['Izan Guevara', 28, 'SPA', 78, 'm2-pramac', 2004], ['Alberto Ferrández', 54, 'SPA', 77, 'm2-pramac', 2004],
    ['Mario Suryo Aji', 64, 'INA', 75, 'm2-asia', 2004], ['Taiyo Furusato', 72, 'JPN', 77, 'm2-asia', 2005],
    ['Ayumu Sasaki', 71, 'JPN', 76, 'm2-rw', 2000], ['Zonta van den Goorbergh', 84, 'NED', 75, 'm2-rw', 2005],
    ['Jorge Navarro', 9, 'SPA', 76, 'm2-forward', 1996], ['Alex Escrig', 11, 'SPA', 73, 'm2-forward', 2001],
  ],
  motogp: [
    ['Marc Márquez', 93, 'SPA', 94, 'gp-ducati', 1993], ['Francesco Bagnaia', 63, 'ITA', 88, 'gp-ducati', 1997],
    ['Marco Bezzecchi', 72, 'ITA', 89, 'gp-aprilia', 1998], ['Jorge Martín', 89, 'SPA', 87, 'gp-aprilia', 1998],
    ['Álex Márquez', 73, 'SPA', 88, 'gp-gresini', 1996], ['Fermín Aldeguer', 54, 'SPA', 84, 'gp-gresini', 2005],
    ['Pedro Acosta', 37, 'SPA', 88, 'gp-ktm', 2004], ['Brad Binder', 33, 'RSA', 82, 'gp-ktm', 1995],
    ['Fabio Di Giannantonio', 49, 'ITA', 84, 'gp-vr46', 1998], ['Franco Morbidelli', 21, 'ITA', 81, 'gp-vr46', 1994],
    ['Ai Ogura', 79, 'JPN', 82, 'gp-trackhouse', 2001], ['Raúl Fernández', 25, 'SPA', 83, 'gp-trackhouse', 2000],
    ['Enea Bastianini', 23, 'ITA', 81, 'gp-tech3', 1997], ['Maverick Viñales', 12, 'SPA', 83, 'gp-tech3', 1995],
    ['Joan Mir', 36, 'SPA', 82, 'gp-honda', 1997], ['Luca Marini', 10, 'ITA', 80, 'gp-honda', 1997],
    ['Fabio Quartararo', 20, 'FRA', 86, 'gp-yamaha', 1999], ['Álex Rins', 42, 'SPA', 78, 'gp-yamaha', 1995],
    ['Johann Zarco', 5, 'FRA', 81, 'gp-lcr', 1990], ['Diogo Moreira', 11, 'BRA', 78, 'gp-lcr', 2004],
    ['Jack Miller', 43, 'AUS', 79, 'gp-pramac', 1995], ['Toprak Razgatlıoğlu', 7, 'TUR', 79, 'gp-pramac', 1996],
  ],
};
const PLAYER_TEAM = 'm3-cip';
const PLAYER_START_SKILL = 72;

// ── Generator nama rookie (fiktif) ──  bobot = seberapa sering negara itu muncul
const NAME_BANK = {
  SPA: { w: 8, first: ['Pablo', 'Hugo', 'Marcos', 'Iker', 'Javier', 'Mario', 'Unai', 'Nil', 'Aleix', 'Gonzalo', 'Rubén', 'Óscar', 'Eric', 'Jaume', 'Adrià'], last: ['Ortega', 'Vidal', 'Serrano', 'Molina', 'Gil', 'Ruiz', 'Navas', 'Blanco', 'Prieto', 'Romero', 'Lozano', 'Castaño', 'Pujol', 'Soler', 'Ferrer', 'Ibarra'] },
  ITA: { w: 4, first: ['Lorenzo', 'Mattia', 'Nicolò', 'Riccardo', 'Tommaso', 'Gabriele', 'Alessio', 'Filippo', 'Davide'], last: ['Rinaldi', 'Ferri', 'Galli', 'Conti', 'Marchetti', 'Fontana', 'Moretti', 'Barbieri', 'Lombardi', 'Gentile'] },
  INA: { w: 3, first: ['Arbi', 'Rizky', 'Fadil', 'Galang', 'Bima', 'Dimas', 'Aldi', 'Raka', 'Fajar'], last: ['Aditama', 'Hidayat', 'Saputra', 'Wijaya', 'Nugroho', 'Santoso', 'Prakoso', 'Kusuma', 'Ramadhan'] },
  JPN: { w: 3, first: ['Kenta', 'Haruki', 'Sota', 'Yuki', 'Ren', 'Daiki', 'Kaito', 'Riku'], last: ['Kobayashi', 'Watanabe', 'Ito', 'Nakamura', 'Fujii', 'Takeda', 'Mori', 'Okada'] },
  MAL: { w: 2, first: ['Danial', 'Haziq', 'Aiman', 'Syafiq', 'Irfan', 'Amir'], last: ['Shahril', 'Rosli', 'Azman', 'Halim', 'Zulkifli', 'Hakimi'] },
  THA: { w: 1, first: ['Pawin', 'Krit', 'Nattapong', 'Thanakorn'], last: ['Suksai', 'Wongsa', 'Chaiyo', 'Boonmee'] },
  AUS: { w: 1, first: ['Jake', 'Liam', 'Cooper', 'Mitchell'], last: ['Harris', 'Walsh', 'Doyle', 'Fraser'] },
  GBR: { w: 1, first: ['Ethan', 'Harry', 'Oliver', 'Callum'], last: ['Clarke', 'Bennett', 'Hughes', 'Fletcher'] },
  FRA: { w: 1, first: ['Lucas', 'Théo', 'Mathis', 'Enzo'], last: ['Moreau', 'Garnier', 'Lefèvre', 'Rousseau'] },
  ARG: { w: 1, first: ['Tomás', 'Mateo', 'Thiago', 'Bautista'], last: ['Ibáñez', 'Acuña', 'Sosa', 'Ledesma'] },
  BRA: { w: 1, first: ['Rafael', 'Gustavo', 'Enzo', 'Caio'], last: ['Souza', 'Castro', 'Ribeiro', 'Barbosa'] },
  NED: { w: 1, first: ['Daan', 'Sem', 'Lars', 'Bram'], last: ['de Vries', 'Bakker', 'Visser', 'Mulder'] },
};

// Kalender: realLap = waktu lap Moto3 (detik) — kelas lain diskalakan lapFactor
// Tiap sirkuit punya bentuk, suasana, dan karakter balap sendiri.
//  shape : titik kontrol lintasan (urutan arah balap, titik 0 = garis start) — dihaluskan Catmull-Rom
//  theme : warna latar/rumput + jenis pemandangan
//  wear  : pengali keausan ban · pass : pengali peluang menyalip
const CIRCUITS = [
  { name: 'Buriram', country: 'Thailand', realLap: 101.6, nick: 'Mata Panah',
    desc: 'Dua lurus panjang bertemu di hairpin tajam — surga menyalip',
    wear: 1.0, pass: 1.3,
    theme: { bg: '#0d1408', grass: '#24361a', scenery: 'fields' },
    shape: [[40,56],[20,56],[10,54],[7,48],[13,41],[40,27],[66,13],[78,6],[87,6],[89,13],[82,19],[71,23],[64,31],[70,38],[81,35],[90,41],[92,50],[86,56],[74,57],[60,56]] },
  { name: 'Autódromo Termas', country: 'Argentina', realLap: 105.2, nick: 'Pampa',
    desc: 'Lurus belakang terpanjang musim ini dan aspal kasar',
    wear: 1.15, pass: 1.15,
    theme: { bg: '#15120a', grass: '#3a3318', scenery: 'shrubs' },
    shape: [[55,8],[80,8],[90,10],[93,17],[88,23],[80,24],[74,30],[80,36],[90,40],[93,48],[88,54],[70,54],[50,54],[30,54],[12,54],[6,48],[10,42],[20,40],[26,34],[20,28],[10,26],[6,19],[10,11],[18,8],[30,8]] },
  { name: 'COTA', country: 'Amerika', realLap: 138.0, nick: 'Ular Texas',
    desc: 'Tanjakan tikungan 1, esses berliku, lalu stadion yang rapat',
    wear: 1.1, pass: 1.0,
    theme: { bg: '#10130b', grass: '#2b3a1a', scenery: 'stands' },
    shape: [[13,36],[13,18],[14,8],[20,5],[24,10],[22,17],[28,22],[34,17],[40,22],[46,17],[52,22],[58,17],[66,16],[84,10],[93,12],[94,19],[86,22],[60,30],[38,36],[32,40],[36,46],[46,44],[54,48],[64,46],[72,50],[70,56],[56,57],[36,57],[22,58],[14,54]] },
  { name: 'Losail', country: 'Qatar', realLap: 118.3, nick: 'Gurun Malam',
    desc: 'Balapan malam: lurus 1 km dan rangkaian tikungan mengalir',
    wear: 1.05, pass: 1.25,
    theme: { bg: '#07070f', grass: '#3d3320', scenery: 'lights' },
    shape: [[45,54],[70,54],[84,52],[90,46],[86,40],[78,38],[74,31],[80,24],[90,20],[92,12],[85,7],[72,8],[62,14],[52,10],[40,8],[28,12],[22,20],[28,27],[36,30],[34,38],[24,40],[14,42],[8,48],[11,53],[20,54]] },
  { name: 'Jerez', country: 'Spanyol', realLap: 102.6, nick: 'Andalusia',
    desc: 'Pendek dan sempit, hairpin terakhir jadi arena duel',
    wear: 1.05, pass: 0.85,
    theme: { bg: '#15100a', grass: '#3a2f17', scenery: 'olives' },
    shape: [[55,52],[75,50],[88,42],[92,30],[86,18],[74,10],[58,8],[44,12],[38,20],[44,28],[56,30],[60,36],[52,42],[40,40],[30,32],[24,22],[16,18],[8,26],[10,38],[18,46],[30,50]] },
  { name: 'Le Mans', country: 'Prancis', realLap: 100.4, nick: 'Stop & Go',
    desc: 'Chicane demi chicane — rem keras, akselerasi, ulangi',
    wear: 0.9, pass: 1.1,
    theme: { bg: '#081009', grass: '#183a20', scenery: 'trees' },
    shape: [[40,52],[70,52],[90,50],[94,42],[86,38],[60,38],[54,32],[60,26],[86,26],[94,20],[88,12],[64,12],[44,14],[30,10],[20,14],[22,24],[30,28],[24,36],[12,38],[6,44],[10,50]] },
  { name: 'Mugello', country: 'Italia', realLap: 112.9, nick: 'Roller Coaster',
    desc: 'Naik-turun bukit Toscana, tikungan cepat, top speed tertinggi',
    wear: 1.1, pass: 1.15,
    theme: { bg: '#07110a', grass: '#1d4222', scenery: 'cypress' },
    shape: [[40,54],[65,54],[80,52],[88,44],[84,36],[74,34],[66,28],[70,18],[82,14],[90,8],[78,4],[60,6],[48,12],[40,20],[30,22],[20,16],[10,18],[6,28],[12,36],[22,38],[26,44],[18,48],[15,52]] },
  { name: 'Assen', country: 'Belanda', realLap: 98.6, nick: 'Katedral',
    desc: 'Panjang, ramping, dan sangat cepat — perubahan arah tanpa henti',
    wear: 0.95, pass: 0.95,
    theme: { bg: '#071209', grass: '#1f4a24', scenery: 'stands' },
    shape: [[42,44],[58,42],[70,36],[82,38],[92,32],[94,22],[88,16],[78,20],[70,16],[66,8],[56,4],[44,8],[36,14],[26,12],[16,16],[8,22],[6,30],[12,34],[14,40],[20,44]] },
  { name: 'Sachsenring', country: 'Jerman', realLap: 89.7, nick: 'Labirin Kiri',
    desc: 'Pendek, padat, hampir semua tikungan ke kiri — susah menyalip',
    wear: 1.15, pass: 0.75,
    theme: { bg: '#060e07', grass: '#163a1b', scenery: 'forest' },
    shape: [[50,56],[30,56],[14,53],[7,44],[7,30],[13,18],[26,9],[44,6],[62,6],[78,10],[89,18],[91,28],[85,35],[75,33],[69,26],[60,29],[61,38],[52,40],[45,33],[37,36],[38,44],[50,46],[64,45],[78,43],[88,47],[87,54],[72,57]] },
  { name: 'Silverstone', country: 'Inggris', realLap: 128.4, nick: 'Lapangan Udara',
    desc: 'Bekas landasan pesawat: lebar, cepat, dengan zig-zag kilat',
    wear: 1.0, pass: 1.1,
    theme: { bg: '#0a100c', grass: '#24402a', scenery: 'runway' },
    shape: [[54,56],[32,56],[16,54],[8,46],[12,38],[22,40],[28,36],[30,30],[30,14],[36,6],[46,8],[52,14],[48,20],[54,26],[50,32],[56,38],[66,40],[80,34],[92,30],[94,40],[88,48],[74,54]] },
  { name: 'Misano', country: 'San Marino', realLap: 98.1, nick: 'Adriatik',
    desc: 'Tepi laut: tikungan panjang melengkung dan dua hairpin',
    wear: 0.95, pass: 0.9,
    theme: { bg: '#08101a', grass: '#22401f', scenery: 'sea-right' },
    shape: [[60,52],[74,50],[84,44],[88,34],[86,22],[78,14],[68,12],[60,18],[62,26],[54,30],[44,26],[40,18],[32,10],[20,10],[10,16],[8,26],[14,32],[22,30],[26,36],[20,42],[14,48],[22,52],[40,52]] },
  { name: 'Motegi', country: 'Jepang', realLap: 116.5, nick: 'Angka Delapan',
    desc: 'Satu-satunya lintasan angka 8 dengan jembatan — rem paling keras',
    wear: 0.9, pass: 1.2,
    theme: { bg: '#0a0f0c', grass: '#203a24', scenery: 'mountains' },
    shape: [[22,52],[10,40],[10,22],[20,10],[34,6],[44,12],[50,24],[56,36],[64,48],[76,54],[88,50],[93,38],[88,26],[92,14],[82,6],[68,10],[60,20],[50,30],[44,42],[36,52]] },
  { name: 'Mandalika', country: 'Indonesia', realLap: 97.8, nick: 'Pantai Kuta',
    desc: 'Di tepi Samudra Hindia: panas, aspal abrasif, ban cepat habis',
    wear: 1.3, pass: 1.0,
    theme: { bg: '#071019', grass: '#2a4a1c', scenery: 'sea-bottom' },
    shape: [[40,50],[64,50],[84,50],[92,42],[88,34],[78,34],[72,26],[78,18],[90,16],[92,8],[82,4],[66,6],[60,14],[62,24],[56,32],[46,32],[40,24],[42,14],[36,6],[22,6],[12,12],[16,20],[24,26],[20,34],[10,38],[8,46],[16,50]] },
  { name: 'Phillip Island', country: 'Australia', realLap: 96.5, nick: 'Tebing Samudra',
    desc: 'Tikungan super cepat di atas tebing, angin laut menggerus ban',
    wear: 1.3, pass: 1.05,
    theme: { bg: '#06101a', grass: '#1f4a26', scenery: 'sea-top' },
    shape: [[55,56],[72,54],[86,48],[92,36],[86,26],[74,26],[66,34],[56,38],[48,32],[52,22],[62,16],[60,9],[44,9],[30,14],[20,24],[24,34],[16,42],[8,48],[12,54],[30,56]] },
  { name: 'Valencia', country: 'Spanyol', realLap: 99.4, nick: 'Stadion',
    desc: 'Oval stadion dengan kait tajam masuk ke tengah tribun',
    wear: 1.0, pass: 0.8,
    theme: { bg: '#120d08', grass: '#3a2c16', scenery: 'stands' },
    shape: [[62,52],[80,52],[92,42],[94,30],[88,18],[74,10],[54,8],[34,10],[18,16],[10,28],[14,38],[26,40],[38,36],[44,28],[56,26],[64,32],[58,40],[46,42],[32,44],[22,48],[30,52],[46,52]] },
];
const TOTAL_ROUNDS = CIRCUITS.length;
const POINTS = [25, 20, 16, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
const SAVE_KEY = 'moto3_career_v2';
