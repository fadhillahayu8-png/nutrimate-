/*
  Data tetap NutriMate: bahan, pantangan, kondisi, resep bawaan, makanan umum.
  Nilai gizi makanan adalah perkiraan.
*/

const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const WAKTU_MAKAN = ['Sarapan', 'Makan siang', 'Makan malam'];
const WAKTU_CATAT = ['Sarapan', 'Makan siang', 'Makan malam', 'Camilan'];
const WAKTU_KODE = ['sarapan', 'siang', 'malam'];

// Nilai gizi per 100 gram. Urutannya jangan diubah karena resep tersimpan memakai nomor urut.
const DAFTAR_BAHAN = [
  { nama: 'Nasi putih',    kalori: 130, protein: 2.7, karbo: 28,  lemak: 0.3, gula: 0,   tag: [] },
  { nama: 'Telur',         kalori: 155, protein: 13,  karbo: 1.1, lemak: 11,  gula: 1.1, tag: ['telur'] },
  { nama: 'Tempe',         kalori: 193, protein: 19,  karbo: 9,   lemak: 11,  gula: 0,   tag: [] },
  { nama: 'Tahu',          kalori: 76,  protein: 8,   karbo: 1.9, lemak: 4.8, gula: 0,   tag: [] },
  { nama: 'Dada ayam',     kalori: 165, protein: 31,  karbo: 0,   lemak: 3.6, gula: 0,   tag: ['daging'] },
  { nama: 'Ikan',          kalori: 206, protein: 22,  karbo: 0,   lemak: 12,  gula: 0,   tag: ['daging', 'seafood'] },
  { nama: 'Bayam',         kalori: 23,  protein: 2.9, karbo: 3.6, lemak: 0.4, gula: 0.4, tag: [] },
  { nama: 'Wortel',        kalori: 41,  protein: 0.9, karbo: 10,  lemak: 0.2, gula: 4.7, tag: [] },
  { nama: 'Kacang tanah',  kalori: 567, protein: 26,  karbo: 16,  lemak: 49,  gula: 4,   tag: ['kacang'] },
  { nama: 'Susu sapi',     kalori: 61,  protein: 3.2, karbo: 4.8, lemak: 3.3, gula: 5,   tag: ['susu'] },
  { nama: 'Pisang',        kalori: 89,  protein: 1.1, karbo: 23,  lemak: 0.3, gula: 12,  tag: [] },
  { nama: 'Roti tawar',    kalori: 265, protein: 9,   karbo: 49,  lemak: 3.2, gula: 5,   tag: ['gluten'] },
  { nama: 'Minyak goreng', kalori: 884, protein: 0,   karbo: 0,   lemak: 100, gula: 0,   tag: [] },
  { nama: 'Gula pasir',    kalori: 387, protein: 0,   karbo: 100, lemak: 0,   gula: 100, tag: ['gula'] },
  { nama: 'Cabai rawit',   kalori: 40,  protein: 1.9, karbo: 8.8, lemak: 0.4, gula: 5.3, tag: [] },
  { nama: 'Santan',        kalori: 230, protein: 2.3, karbo: 5.5, lemak: 24,  gula: 3.3, tag: [] },
  { nama: 'Jeruk',         kalori: 47,  protein: 0.9, karbo: 12,  lemak: 0.1, gula: 9.4, tag: [] },
  { nama: 'Tomat',         kalori: 18,  protein: 0.9, karbo: 3.9, lemak: 0.2, gula: 2.6, tag: [] }
];

// ===== Pantangan =====
// Nama pilihan di layar dan tag yang dicek
const PANTANGAN = {
  'Vegetarian': 'daging',
  'Alergi kacang': 'kacang',
  'Alergi telur': 'telur',
  'Alergi susu': 'susu',
  'Alergi seafood': 'seafood',
  'Bebas gluten': 'gluten',
  'Rendah gula': 'gula'
};

const KELOMPOK_PANTANGAN = [
  {
    judul: 'Alergi',
    keterangan: 'Makanan yang tidak boleh kamu makan sama sekali.',
    isi: ['Alergi kacang', 'Alergi telur', 'Alergi susu', 'Alergi seafood']
  },
  {
    judul: 'Pola makan',
    keterangan: 'Pilihan atau anjuran, bukan alergi.',
    isi: ['Vegetarian', 'Bebas gluten', 'Rendah gula']
  }
];

const ARTI_PANTANGAN = {
  'Vegetarian': 'Tidak makan daging dan ikan. Telur dan susu tetap boleh.',
  'Bebas gluten': 'Menghindari gandum dan terigu.',
  'Rendah gula': 'Anjuran membatasi gula, bukan larangan total.'
};

// Kata di daftar bahan kemasan yang menandakan suatu tag (Indonesia dan Inggris)
const KATA_KUNCI = {
  daging: ['ayam', 'chicken', 'sapi', 'beef', 'babi', 'pork', 'daging', 'meat', 'gelatin',
           'kaldu ayam', 'kaldu sapi', 'lard', 'bacon', 'sosis', 'bakso'],
  kacang: ['kacang', 'peanut', 'groundnut', 'almond', 'mede', 'walnut', 'hazelnut', 'pistachio', 'kenari'],
  telur: ['telur', 'egg', 'albumin', 'mayones', 'mayonnaise'],
  susu: ['susu', 'milk', 'whey', 'kasein', 'casein', 'laktosa', 'lactose', 'keju', 'cheese',
         'mentega', 'butter', 'krim', 'cream', 'yogurt', 'yoghurt'],
  seafood: ['udang', 'shrimp', 'prawn', 'ikan', 'fish', 'cumi', 'squid', 'kepiting', 'crab',
            'kerang', 'sarden', 'tuna', 'teri', 'anchovy', 'terasi', 'surimi'],
  gluten: ['gandum', 'wheat', 'terigu', 'gluten', 'jelai', 'barley', 'rye', 'ekstrak malt', 'malt extract'],
  gula: []
};

// Nama lain gula yang sering muncul di daftar bahan
const NAMA_LAIN_GULA = [
  'sukrosa', 'sucrose', 'glukosa', 'glucose', 'fruktosa', 'fructose', 'laktosa', 'maltosa', 'dekstrosa',
  'sirup', 'sirop', 'syrup', 'madu', 'molase', 'gula aren', 'gula kelapa',
  'gula merah', 'gula palma', 'kental manis'
];

// ===== Kondisi kesehatan khusus =====
// batas: [batasi, hindari] untuk nilai per sajian (produk kemasan)
// batasMakanan: batas untuk makanan jadi per porsi
// kata: kata di daftar bahan yang ditandai merah
// bahan: nama bahan di fitur Resep yang ditandai
// tagHindari: tag makanan jadi yang ditandai merah
const KONDISI = {
  'Diabetes': {
    saran: 'Batasi yang manis, termasuk sirup, madu, dan susu kental manis.',
    batas: { gula: [5, 10] },
    batasMakanan: { gula: [8, 15] },
    kata: ['sirup', 'sirop', 'syrup', 'fruktosa', 'glukosa', 'madu', 'kental manis'],
    bahan: ['Gula pasir'],
    tingkatBahan: 'hindari',
    tagHindari: ['manis']
  },
  'Hipertensi': {
    saran: 'Batasi yang asin dan tinggi natrium, seperti mi instan, makanan kaleng, dan penyedap.',
    batas: { natrium: [200, 400] },
    batasMakanan: { natrium: [600, 1000] },
    kata: ['monosodium', 'msg', 'penyedap'],
    bahan: [],
    tingkatBahan: 'batasi',
    tagHindari: []
  },
  'Gagal ginjal': {
    saran: 'Batasi natrium, kalium, dan fosfor. Aturannya beda tiap tahap, jadi ikuti anjuran dokter atau ahli gizimu.',
    batas: { natrium: [150, 300] },
    batasMakanan: { natrium: [400, 700] },
    kata: ['kalium', 'potasium', 'fosfat', 'phosphate'],
    bahan: ['Pisang', 'Bayam', 'Tomat', 'Kacang tanah'],
    tingkatBahan: 'batasi',
    tagHindari: []
  },
  'Maag kronis': {
    saran: 'Hindari yang pedas, asam, bersoda, dan berkafein, serta gorengan dan makanan bersantan.',
    batas: {},
    batasMakanan: {},
    kata: ['cabai', 'cabe', 'pedas', 'cuka', 'asam jawa', 'asam sitrat', 'karbonasi', 'kopi', 'kafein', 'cokelat', 'coklat', 'mint'],
    bahan: ['Cabai rawit', 'Jeruk', 'Tomat', 'Santan'],
    tingkatBahan: 'hindari',
    tagHindari: ['pedas', 'asam', 'santan', 'gorengan']
  },
  'Celiac / sensitif gluten': {
    saran: 'Hindari semua yang mengandung gandum, terigu, jelai, dan malt.',
    batas: {},
    batasMakanan: {},
    kata: KATA_KUNCI.gluten,
    bahan: ['Roti tawar'],
    tingkatBahan: 'hindari',
    tagHindari: ['gluten']
  },
  'Kolesterol tinggi': {
    saran: 'Batasi lemak jenuh, gorengan, jeroan, santan, dan mentega.',
    batas: { jenuh: [3, 5] },
    batasMakanan: { jenuh: [4, 8] },
    kata: ['lemak babi', 'mentega', 'margarin', 'jeroan', 'minyak sawit', 'santan'],
    bahan: ['Santan', 'Minyak goreng'],
    tingkatBahan: 'batasi',
    tagHindari: ['santan', 'gorengan']
  },
  'Asam urat': {
    saran: 'Batasi jeroan, emping, sarden, kerang, dan minuman beralkohol.',
    batas: {},
    batasMakanan: {},
    kata: ['jeroan', 'emping', 'melinjo', 'sarden', 'kerang', 'alkohol'],
    bahan: [],
    tingkatBahan: 'batasi',
    tagHindari: ['jeroan']
  }
};

// Kata yang tampil di pesan untuk tiap tag makanan
const NAMA_TAG = {
  pedas: 'pedas', asam: 'asam', santan: 'bersantan', gorengan: 'gorengan',
  manis: 'manis', gluten: 'mengandung gluten', jeroan: 'jeroan'
};

// ===== Resep bawaan untuk menu mingguan =====
// Isi bahan: [nama bahan, gram per porsi]
const RESEP_BAWAAN = [
  { nama: 'Nasi telur dadar bayam',   waktu: 'sarapan', bahan: [['Nasi putih', 150], ['Telur', 60], ['Bayam', 50], ['Minyak goreng', 5]] },
  { nama: 'Roti telur tomat',         waktu: 'sarapan', bahan: [['Roti tawar', 60], ['Telur', 60], ['Tomat', 50], ['Minyak goreng', 3]] },
  { nama: 'Nasi tempe orek wortel',   waktu: 'sarapan', bahan: [['Nasi putih', 150], ['Tempe', 60], ['Wortel', 30], ['Minyak goreng', 5]] },
  { nama: 'Pisang dan susu',          waktu: 'sarapan', bahan: [['Pisang', 100], ['Susu sapi', 200]] },
  { nama: 'Bubur ayam wortel',        waktu: 'sarapan', bahan: [['Nasi putih', 100], ['Dada ayam', 50], ['Wortel', 30]] },
  { nama: 'Nasi tahu orak-arik wortel', waktu: 'sarapan', bahan: [['Nasi putih', 150], ['Tahu', 80], ['Wortel', 30], ['Minyak goreng', 5]] },
  { nama: 'Telur rebus dan pisang',   waktu: 'sarapan', bahan: [['Telur', 120], ['Pisang', 100], ['Nasi putih', 100]] },
  { nama: 'Roti pisang susu',         waktu: 'sarapan', bahan: [['Roti tawar', 60], ['Pisang', 80], ['Susu sapi', 150]] },
  { nama: 'Nasi tempe tumis bayam',   waktu: 'sarapan', bahan: [['Nasi putih', 150], ['Tempe', 60], ['Bayam', 50], ['Minyak goreng', 5]] },

  { nama: 'Nasi ayam tumis sayur',    waktu: 'siang', bahan: [['Nasi putih', 150], ['Dada ayam', 100], ['Wortel', 50], ['Bayam', 50], ['Minyak goreng', 8]] },
  { nama: 'Nasi pecel tahu',          waktu: 'siang', bahan: [['Nasi putih', 150], ['Tahu', 100], ['Bayam', 60], ['Kacang tanah', 30]] },
  { nama: 'Nasi ikan bakar tomat',    waktu: 'siang', bahan: [['Nasi putih', 150], ['Ikan', 100], ['Tomat', 50]] },
  { nama: 'Nasi tahu tempe sayur',    waktu: 'siang', bahan: [['Nasi putih', 150], ['Tahu', 80], ['Tempe', 60], ['Wortel', 40], ['Minyak goreng', 8]] },
  { nama: 'Nasi telur balado',        waktu: 'siang', bahan: [['Nasi putih', 150], ['Telur', 120], ['Cabai rawit', 15], ['Tomat', 50], ['Minyak goreng', 8]] },
  { nama: 'Nasi ayam tahu sayur',     waktu: 'siang', bahan: [['Nasi putih', 150], ['Dada ayam', 80], ['Tahu', 60], ['Bayam', 50], ['Minyak goreng', 8]] },
  { nama: 'Nasi ikan tumis wortel',   waktu: 'siang', bahan: [['Nasi putih', 150], ['Ikan', 100], ['Wortel', 50], ['Minyak goreng', 8]] },
  { nama: 'Nasi telur sayur bayam',   waktu: 'siang', bahan: [['Nasi putih', 150], ['Telur', 120], ['Bayam', 60], ['Minyak goreng', 6]] },
  { nama: 'Nasi tempe tahu tomat',    waktu: 'siang', bahan: [['Nasi putih', 150], ['Tempe', 60], ['Tahu', 60], ['Tomat', 50], ['Minyak goreng', 8]] },

  { nama: 'Sup ayam wortel tomat',    waktu: 'malam', bahan: [['Dada ayam', 100], ['Wortel', 60], ['Tomat', 40], ['Nasi putih', 100]] },
  { nama: 'Tumis tahu bayam',         waktu: 'malam', bahan: [['Tahu', 100], ['Bayam', 80], ['Nasi putih', 120], ['Minyak goreng', 5]] },
  { nama: 'Ikan kuah tomat',          waktu: 'malam', bahan: [['Ikan', 100], ['Tomat', 80], ['Nasi putih', 120]] },
  { nama: 'Opor ayam sederhana',      waktu: 'malam', bahan: [['Dada ayam', 100], ['Santan', 60], ['Nasi putih', 120]] },
  { nama: 'Tempe tumis wortel',       waktu: 'malam', bahan: [['Tempe', 100], ['Wortel', 60], ['Nasi putih', 120], ['Minyak goreng', 6]] },
  { nama: 'Sup tahu sayur',           waktu: 'malam', bahan: [['Tahu', 100], ['Wortel', 50], ['Bayam', 50], ['Nasi putih', 100]] },
  { nama: 'Ikan tumis bayam',         waktu: 'malam', bahan: [['Ikan', 100], ['Bayam', 80], ['Nasi putih', 120], ['Minyak goreng', 6]] },
  { nama: 'Telur tomat',              waktu: 'malam', bahan: [['Telur', 120], ['Tomat', 80], ['Nasi putih', 120], ['Minyak goreng', 6]] },
  { nama: 'Ayam tumis tomat wortel',  waktu: 'malam', bahan: [['Dada ayam', 100], ['Tomat', 50], ['Wortel', 50], ['Nasi putih', 120], ['Minyak goreng', 6]] }
].map(function (r) {
  return {
    nama: r.nama,
    waktu: r.waktu,
    porsi: 1,
    bawaan: true,
    bahan: r.bahan.map(function (x) {
      return {
        index: DAFTAR_BAHAN.findIndex(function (b) { return b.nama === x[0]; }),
        gram: x[1]
      };
    })
  };
}).filter(function (r) {
  // buang resep yang bahannya tidak ditemukan
  return r.bahan.every(function (b) { return b.index >= 0; });
});

// ===== Makanan umum untuk catatan harian =====
// Urutan: nama, takaran, kalori, protein, karbo, lemak, gula, natrium (mg), lemak jenuh, tag
// Semua nilai adalah perkiraan dan bisa berbeda tergantung cara masak dan porsi.
const MAKANAN_UMUM = [
  ['Nasi putih', '1 piring (150 g)', 195, 3.6, 42, 0.4, 0, 2, 0.1, ''],
  ['Nasi goreng', '1 piring', 340, 9, 48, 12, 3, 780, 3, 'telur'],
  ['Nasi uduk', '1 piring', 300, 5, 48, 9, 1, 500, 6, 'santan'],
  ['Bubur ayam', '1 mangkuk', 300, 12, 45, 8, 1, 700, 2, 'daging'],
  ['Mi goreng', '1 piring', 400, 9, 55, 16, 6, 1000, 4, 'gluten,telur'],
  ['Mi instan goreng', '1 bungkus', 380, 8, 54, 14, 4, 900, 6, 'gluten'],
  ['Mie ayam', '1 mangkuk', 420, 18, 55, 14, 3, 1100, 4, 'daging,gluten'],
  ['Bakso', '1 mangkuk', 350, 18, 40, 12, 2, 1200, 5, 'daging,gluten'],
  ['Soto ayam', '1 mangkuk (tanpa nasi)', 200, 15, 10, 10, 1, 900, 3, 'daging'],
  ['Lontong sayur', '1 porsi', 350, 8, 48, 14, 3, 900, 8, 'santan,pedas'],
  ['Gado-gado', '1 porsi', 300, 12, 25, 18, 8, 600, 4, 'kacang'],
  ['Pecel sayur', '1 porsi (tanpa nasi)', 200, 8, 18, 12, 6, 450, 2, 'kacang'],
  ['Tumis kangkung', '1 porsi', 90, 3, 6, 6, 2, 450, 1, ''],
  ['Sayur bayam bening', '1 mangkuk', 40, 3, 6, 0.5, 1, 300, 0.1, ''],
  ['Sayur sop', '1 mangkuk', 90, 4, 12, 3, 4, 450, 1, ''],
  ['Capcay', '1 porsi', 150, 8, 14, 7, 4, 650, 1.5, 'daging,seafood'],
  ['Ayam goreng', '1 potong', 260, 22, 6, 16, 0, 450, 4, 'daging,gorengan'],
  ['Ayam bakar', '1 potong', 210, 24, 4, 10, 3, 400, 3, 'daging'],
  ['Opor ayam', '1 porsi', 300, 20, 5, 22, 1, 600, 12, 'daging,santan'],
  ['Gulai ayam', '1 porsi', 300, 20, 6, 22, 1, 700, 11, 'daging,santan,pedas'],
  ['Rendang', '1 potong', 250, 20, 4, 18, 1, 500, 9, 'daging,santan,pedas'],
  ['Sate ayam', '5 tusuk', 250, 25, 10, 12, 6, 500, 3, 'daging,kacang'],
  ['Ikan goreng', '1 potong sedang', 220, 22, 4, 12, 0, 350, 3, 'daging,seafood,gorengan'],
  ['Pepes ikan', '1 bungkus', 130, 17, 3, 6, 1, 350, 1.5, 'daging,seafood'],
  ['Telur dadar', '1 butir', 110, 7, 1, 9, 0.5, 180, 2.5, 'telur'],
  ['Telur rebus', '1 butir', 75, 6, 0.5, 5, 0.5, 65, 1.6, 'telur'],
  ['Telur ceplok', '1 butir', 90, 6, 0.5, 7, 0.4, 95, 2, 'telur'],
  ['Tempe goreng', '2 potong', 160, 10, 8, 10, 0, 150, 2, 'gorengan'],
  ['Tahu goreng', '2 potong', 140, 9, 4, 10, 0.5, 200, 1.5, 'gorengan'],
  ['Siomay', '1 porsi', 300, 15, 30, 12, 5, 800, 3, 'seafood,kacang,gluten'],
  ['Batagor', '1 porsi', 400, 16, 35, 22, 6, 900, 4, 'seafood,kacang,gluten,gorengan'],
  ['Bakwan', '2 buah', 220, 4, 24, 12, 2, 300, 2, 'gorengan,gluten'],
  ['Pisang goreng', '2 buah', 250, 2, 40, 10, 14, 80, 2, 'gorengan,manis,gluten'],
  ['Bubur kacang hijau', '1 mangkuk', 250, 7, 45, 5, 22, 20, 4, 'santan,manis'],
  ['Roti tawar selai', '2 lembar', 260, 6, 45, 6, 14, 330, 1.5, 'gluten,manis'],
  ['Oatmeal', '1 mangkuk', 150, 5, 27, 3, 1, 5, 0.5, 'gluten'],
  ['Pisang', '1 buah', 90, 1, 23, 0.3, 12, 1, 0.1, ''],
  ['Jeruk', '1 buah', 60, 1, 15, 0.2, 12, 0, 0, 'asam'],
  ['Pepaya', '1 potong', 55, 0.8, 14, 0.2, 9, 8, 0, ''],
  ['Semangka', '1 potong', 50, 1, 12, 0.2, 10, 2, 0, ''],
  ['Susu sapi', '1 gelas', 120, 6, 9, 6, 9, 100, 3.5, 'susu'],
  ['Yoghurt', '1 cup', 130, 5, 20, 3, 15, 70, 2, 'susu'],
  ['Teh manis', '1 gelas', 90, 0, 22, 0, 21, 5, 0, 'manis'],
  ['Es teh manis', '1 gelas besar', 120, 0, 30, 0, 28, 8, 0, 'manis'],
  ['Kopi susu', '1 gelas', 220, 5, 30, 8, 25, 100, 5, 'susu,manis'],
  ['Kerupuk', '1 genggam', 100, 1, 14, 5, 0, 250, 2, 'gorengan'],
  ['Biskuit', '4 keping', 120, 2, 18, 5, 7, 110, 2.5, 'gluten,manis,susu'],
  ['Cokelat batang', '1 batang kecil', 135, 2, 14, 8, 12, 15, 5, 'manis,susu'],
  ['Sambal', '1 sendok makan', 20, 0.4, 3, 1, 1.5, 150, 0.1, 'pedas']
].map(function (m) {
  return {
    nama: m[0], takaran: m[1], kalori: m[2], protein: m[3], karbo: m[4],
    lemak: m[5], gula: m[6], natrium: m[7], jenuh: m[8],
    tag: m[9] ? m[9].split(',') : []
  };
});


// sajian: ukuran satu sajian dalam gram/ml. Angka lain per sajian.
const PRODUK_LOKAL = [
  // Mi Instan
  { nama: 'Indomie Mi Goreng Original', sajian: 85, kalori: 380, gula: 6, natrium: 1070, serat: 3, jenuh: 7, bahan: 'tepung terigu, minyak nabati, tepung tapioka, garam, kecap manis, gula, bawang merah, cabai, monosodium glutamat' },
  { nama: 'Indomie Kuah Rasa Soto Mie', sajian: 70, kalori: 310, gula: 2, natrium: 1120, serat: 2, jenuh: 6, bahan: 'tepung terigu, minyak nabati, garam, ekstrak daging ayam, gula, bawang putih, lada, monosodium glutamat' },
  { nama: 'Mie Sedaap Goreng', sajian: 90, kalori: 400, gula: 8, natrium: 1080, serat: 3, jenuh: 7, bahan: 'tepung terigu, minyak nabati, garam, kecap manis, gula, bawang goreng, monosodium glutamat' },
  { nama: 'Supermi Ayam Bawang', sajian: 75, kalori: 340, gula: 3, natrium: 1050, serat: 2, jenuh: 6, bahan: 'tepung terigu, minyak nabati, garam, kaldu ayam, bawang, gula, monosodium glutamat' },
  { nama: 'Pop Mie Rasa Ayam', sajian: 75, kalori: 350, gula: 4, natrium: 1150, serat: 2, jenuh: 7, bahan: 'tepung terigu, minyak nabati, garam, kaldu ayam, wortel, daun bawang, monosodium glutamat' },
  { nama: 'Sarimi Isi 2 Ayam Kecap', sajian: 126, kalori: 580, gula: 9, natrium: 1450, serat: 4, jenuh: 11, bahan: 'tepung terigu, minyak nabati, kecap manis, garam, gula, bawang putih, kaldu ayam, monosodium glutamat' },

  // Biskuit & Roti
  { nama: 'Roma Malkist Crackers', sajian: 27, kalori: 130, gula: 3, natrium: 180, serat: 1, jenuh: 2.5, bahan: 'tepung terigu, minyak nabati, gula, tapioka, ekstrak malt, susu bubuk, ragi, garam' },
  { nama: 'Roma Kelapa', sajian: 36, kalori: 170, gula: 7, natrium: 110, serat: 2, jenuh: 4, bahan: 'tepung terigu, gula, minyak nabati, kelapa parut, susu bubuk, garam, pengembang' },
  { nama: 'Oreo Original', sajian: 28, kalori: 140, gula: 10, natrium: 115, serat: 1, jenuh: 2.5, bahan: 'gula, tepung terigu, minyak nabati, cokelat bubuk, sirup fruktosa, pengembang, garam' },
  { nama: 'Better Sandwich Biscuit', sajian: 22, kalori: 110, gula: 7, natrium: 75, serat: 0.5, jenuh: 3, bahan: 'tepung terigu, gula, minyak nabati, cokelat bubuk, susu bubuk, dekstrosa, garam' },
  { nama: 'Sari Roti Tawar Kupas', sajian: 50, kalori: 130, gula: 3, natrium: 190, serat: 1, jenuh: 0.5, bahan: 'tepung terigu, air, gula, margarin, ragi, susu bubuk, garam' },
  { nama: 'Regal Marie', sajian: 25, kalori: 110, gula: 6, natrium: 95, serat: 1, jenuh: 1.5, bahan: 'tepung terigu, gula, susu bubuk, mentega, telur, garam' },
  { nama: 'Khong Guan Malkist Abon', sajian: 27, kalori: 130, gula: 3, natrium: 200, serat: 1, jenuh: 2.5, bahan: 'tepung terigu, minyak nabati, abon sapi, gula, garam, susu bubuk, monosodium glutamat' },
  { nama: 'Slai O Lai Blueberry', sajian: 32, kalori: 130, gula: 10, natrium: 70, serat: 1, jenuh: 1.5, bahan: 'tepung terigu, gula, glukosa, minyak nabati, susu bubuk, konsentrat blueberry, garam' },

  // Camilan Gurih & Kacang
  { nama: 'Chitato Rasa Sapi Panggang', sajian: 20, kalori: 110, gula: 1, natrium: 120, serat: 1, jenuh: 3, bahan: 'kentang, minyak kelapa sawit, bumbu rasa sapi panggang, gula, garam, monosodium glutamat, kecap bubuk' },
  { nama: 'Lays / Chitato Lite Rumput Laut', sajian: 20, kalori: 100, gula: 1, natrium: 110, serat: 1, jenuh: 2.5, bahan: 'kentang, minyak kelapa sawit, rumput laut, garam, gula, monosodium glutamat' },
  { nama: 'Qtela Singkong Balado', sajian: 20, kalori: 110, gula: 2, natrium: 130, serat: 1, jenuh: 2.5, bahan: 'singkong, minyak kelapa sawit, cabai, gula, garam, bawang putih, monosodium glutamat' },
  { nama: 'Taro Net Seaweed', sajian: 18, kalori: 90, gula: 1, natrium: 140, serat: 0.5, jenuh: 2, bahan: 'tepung terigu, minyak nabati, pati kentang, rumput laut, garam, gula, monosodium glutamat' },
  { nama: 'Garuda Kacang Kulit', sajian: 20, kalori: 120, gula: 1, natrium: 90, serat: 2, jenuh: 1.5, bahan: 'kacang tanah, garam' },
  { nama: 'Dua Kelinci Kacang Sukro', sajian: 20, kalori: 110, gula: 2, natrium: 110, serat: 1, jenuh: 2, bahan: 'kacang tanah, tepung tapioka, minyak nabati, gula, garam, bawang putih' },
  { nama: 'Kusuka Keripik Singkong Keju', sajian: 20, kalori: 100, gula: 1, natrium: 125, serat: 1, jenuh: 2.5, bahan: 'singkong, minyak kelapa sawit, bubuk keju, gula, garam, monosodium glutamat' },

  // Minuman Kemasan
  { nama: 'Teh Botol Sosro Kotak', sajian: 250, kalori: 90, gula: 22, natrium: 10, serat: 0, jenuh: 0, bahan: 'air, gula pasir, ekstrak teh melati' },
  { nama: 'Teh Pucuk Harum', sajian: 350, kalori: 120, gula: 28, natrium: 20, serat: 0, jenuh: 0, bahan: 'air, gula pasir, teh melati' },
  { nama: 'Ultra Milk Full Cream', sajian: 250, kalori: 150, gula: 11, natrium: 105, serat: 0, jenuh: 5, bahan: 'susu sapi segar, garam' },
  { nama: 'Ultra Milk Cokelat', sajian: 250, kalori: 160, gula: 22, natrium: 115, serat: 1, jenuh: 4, bahan: 'susu sapi segar, sukrosa, cokelat bubuk, garam' },
  { nama: 'Bear Brand Susu Steril', sajian: 189, kalori: 120, gula: 9, natrium: 85, serat: 0, jenuh: 4, bahan: 'susu sapi murni' },
  { nama: 'Good Day Cappuccino', sajian: 25, kalori: 110, gula: 14, natrium: 40, serat: 0, jenuh: 2.5, bahan: 'gula, krimer nabati, kopi instan, cokelat granul, susu skim' },
  { nama: 'Milo UHT Active-Go', sajian: 180, kalori: 130, gula: 14, natrium: 65, serat: 1, jenuh: 2, bahan: 'air, susu bubuk skim, ekstrak malt, gula, bubuk kakao, minyak nabati' },
  { nama: 'Pocari Sweat', sajian: 250, kalori: 60, gula: 15, natrium: 110, serat: 0, jenuh: 0, bahan: 'air, gula, pengatur keasaman, asam sitrat, garam, kalium klorida' },
  { nama: 'Yakult', sajian: 65, kalori: 50, gula: 10, natrium: 15, serat: 0, jenuh: 0, bahan: 'air, sukrosa, susu bubuk skim, dekstrosa, bakteri Lactobacillus casei' },
  { nama: 'Buavita Jambu', sajian: 250, kalori: 120, gula: 24, natrium: 15, serat: 2, jenuh: 0, bahan: 'air, sari buah jambu, gula pasir, asam sitrat, vitamin C' },
  { nama: 'Hydro Coco', sajian: 250, kalori: 60, gula: 12, natrium: 35, serat: 0, jenuh: 0, bahan: 'air kelapa asli, konsentrat air kelapa' },

  // Sereal & Pelengkap
  { nama: 'Quaker Oats Instan', sajian: 35, kalori: 140, gula: 0, natrium: 0, serat: 4, jenuh: 0.5, bahan: 'oat gandum utuh' },
  { nama: 'Koko Krunch', sajian: 30, kalori: 110, gula: 9, natrium: 60, serat: 2, jenuh: 0.5, bahan: 'gandum utuh, tepung terigu, gula, ekstrak malt, bubuk kakao, minyak nabati, garam' },
  { nama: 'Sari Roti Dorayaki Cokelat', sajian: 55, kalori: 160, gula: 12, natrium: 120, serat: 1, jenuh: 2, bahan: 'tepung terigu, telur, gula, air, cokelat pasta, madu, pengembang, susu bubuk' }
];