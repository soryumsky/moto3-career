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
const CLASSES = {
  moto3:  { id: 'moto3',  label: 'Moto3',  lapFactor: 1.000, color: '#2ec4b6', next: 'moto2' },
  moto2:  { id: 'moto2',  label: 'Moto2',  lapFactor: 0.945, color: '#3a86ff', next: 'motogp' },
  motogp: { id: 'motogp', label: 'MotoGP', lapFactor: 0.885, color: '#e8b400', next: null },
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
const CIRCUITS = [
  { name: 'Buriram',          country: 'Thailand',   realLap: 101.6 },
  { name: 'Autódromo Termas', country: 'Argentina',  realLap: 105.2 },
  { name: 'COTA',             country: 'Amerika',    realLap: 138.0 },
  { name: 'Losail',           country: 'Qatar',      realLap: 118.3 },
  { name: 'Jerez',            country: 'Spanyol',    realLap: 102.6 },
  { name: 'Le Mans',          country: 'Prancis',    realLap: 100.4 },
  { name: 'Mugello',          country: 'Italia',     realLap: 112.9 },
  { name: 'Assen',            country: 'Belanda',    realLap: 98.6 },
  { name: 'Sachsenring',      country: 'Jerman',     realLap: 89.7 },
  { name: 'Silverstone',      country: 'Inggris',    realLap: 128.4 },
  { name: 'Misano',           country: 'San Marino', realLap: 98.1 },
  { name: 'Motegi',           country: 'Jepang',     realLap: 116.5 },
  { name: 'Mandalika',        country: 'Indonesia',  realLap: 97.8 },
  { name: 'Phillip Island',   country: 'Australia',  realLap: 96.5 },
  { name: 'Valencia',         country: 'Spanyol',    realLap: 99.4 },
];
const TOTAL_ROUNDS = CIRCUITS.length;
const POINTS = [25, 20, 16, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
const SAVE_KEY = 'moto3_career_v2';
