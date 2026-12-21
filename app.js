// ===== 1. Isi dua baris ini dengan data dari Supabase =====
const SUPABASE_URL = 'https://umaninmssrsjsctpmjyv.supabase.co';
const SUPABASE_KEY = 'sb_publishable_kEn2K1iKbeeBBZU7X7a6jA_zRoK5gT2';

// Sesi login disimpan di sessionStorage, jadi hilang saat tab atau browser ditutup
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { storage: window.sessionStorage }
});

// ===== 2. Data tetap =====
const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const WAKTU_MAKAN = ['Sarapan', 'Makan siang', 'Makan malam'];

// Nilai gizi per 100 gram
const DAFTAR_BAHAN = [
  { nama: 'Nasi putih',   kalori: 130, protein: 2.7, karbo: 28,  lemak: 0.3, gula: 0,   tag: [] },
  { nama: 'Telur',        kalori: 155, protein: 13,  karbo: 1.1, lemak: 11,  gula: 1.1, tag: ['telur'] },
  { nama: 'Tempe',        kalori: 193, protein: 19,  karbo: 9,   lemak: 11,  gula: 0,   tag: [] },
  { nama: 'Tahu',         kalori: 76,  protein: 8,   karbo: 1.9, lemak: 4.8, gula: 0,   tag: [] },
  { nama: 'Dada ayam',    kalori: 165, protein: 31,  karbo: 0,   lemak: 3.6, gula: 0,   tag: ['daging'] },
  { nama: 'Ikan',         kalori: 206, protein: 22,  karbo: 0,   lemak: 12,  gula: 0,   tag: ['daging', 'seafood'] },
  { nama: 'Bayam',        kalori: 23,  protein: 2.9, karbo: 3.6, lemak: 0.4, gula: 0.4, tag: [] },
  { nama: 'Wortel',       kalori: 41,  protein: 0.9, karbo: 10,  lemak: 0.2, gula: 4.7, tag: [] },
  { nama: 'Kacang tanah', kalori: 567, protein: 26,  karbo: 16,  lemak: 49,  gula: 4,   tag: ['kacang'] },
  { nama: 'Susu sapi',    kalori: 61,  protein: 3.2, karbo: 4.8, lemak: 3.3, gula: 5,   tag: ['susu'] },
  { nama: 'Pisang',       kalori: 89,  protein: 1.1, karbo: 23,  lemak: 0.3, gula: 12,  tag: [] },
  { nama: 'Roti tawar',   kalori: 265, protein: 9,   karbo: 49,  lemak: 3.2, gula: 5,   tag: ['gluten'] },
  { nama: 'Minyak goreng', kalori: 884, protein: 0,  karbo: 0,   lemak: 100, gula: 0,   tag: [] },
  { nama: 'Gula pasir',   kalori: 387, protein: 0,   karbo: 100, lemak: 0,   gula: 100, tag: ['gula'] },
  { nama: 'Cabai rawit',  kalori: 40,  protein: 1.9, karbo: 8.8, lemak: 0.4, gula: 5.3, tag: [] },
  { nama: 'Santan',       kalori: 230, protein: 2.3, karbo: 5.5, lemak: 24,  gula: 3.3, tag: [] },
  { nama: 'Jeruk',        kalori: 47,  protein: 0.9, karbo: 12,  lemak: 0.1, gula: 9.4, tag: [] },
  { nama: 'Tomat',        kalori: 18,  protein: 0.9, karbo: 3.9, lemak: 0.2, gula: 2.6, tag: [] }
];

// Perkiraan harga per kg (Rp). Ini cuma tebakan, ganti dengan harga di pasar tempatmu
const HARGA_KG = {
  'Nasi putih': 6000, 'Telur': 30000, 'Tempe': 16000, 'Tahu': 15000,
  'Dada ayam': 40000, 'Ikan': 35000, 'Bayam': 15000, 'Wortel': 15000,
  'Kacang tanah': 40000, 'Susu sapi': 20000, 'Pisang': 20000, 'Roti tawar': 30000,
  'Minyak goreng': 20000, 'Gula pasir': 18000, 'Cabai rawit': 60000,
  'Santan': 30000, 'Jeruk': 25000, 'Tomat': 15000
};

// Harga satu porsi resep
function hargaResep(resep) {
  let total = 0;
  resep.bahan.forEach(function (b) {
    total += (b.gram / 1000) * (HARGA_KG[DAFTAR_BAHAN[b.index].nama] || 0);
  });
  return total / resep.porsi;
}

// Kebutuhan kalori per hari, rumus Mifflin-St Jeor dikali faktor aktivitas. Cuma perkiraan
function targetKalori() {
  const t = S.tubuh;
  if (!t || !t.umur || !t.berat || !t.tinggi) return 0;
  const dasar = 10 * t.berat + 6.25 * t.tinggi - 5 * t.umur + (t.jk === 'l' ? 5 : -161);
  const faktor = { ringan: 1.2, sedang: 1.375, aktif: 1.55 }[t.aktivitas] || 1.2;
  return Math.round(dasar * faktor);
}

// Nama pantangan di chip dan tag yang dicek
const PANTANGAN = {
  'Vegetarian': 'daging',
  'Alergi kacang': 'kacang',
  'Alergi telur': 'telur',
  'Alergi susu': 'susu',
  'Alergi seafood': 'seafood',
  'Bebas gluten': 'gluten',
  'Rendah gula': 'gula'
};

// Kata di daftar bahan kemasan yang menandakan suatu tag
const KATA_KUNCI = {
  daging: ['ayam', 'sapi', 'babi', 'daging', 'gelatin'],
  kacang: ['kacang'],
  telur: ['telur'],
  susu: ['susu', 'keju', 'whey', 'laktosa'],
  seafood: ['udang', 'ikan', 'cumi', 'kepiting'],
  gluten: ['gandum', 'terigu', 'gluten'],
  gula: []
};

// Daftar tab beserta nama langkah-langkahnya
const TAB = {
  label:   { judul: 'Cek Label',     langkah: ['Nilai gizi', 'Bahan', 'Hasil'] },
  banding: { judul: 'Bandingkan',    langkah: ['Produk pertama', 'Produk kedua', 'Hasil'] },
  resep:   { judul: 'Resep',         langkah: ['Cari resep', 'Nama resep', 'Bahan', 'Hasil gizi'] },
  menu:    { judul: 'Menu Mingguan', langkah: ['Preferensi', 'Menu seminggu', 'Belanja'] },
  profil:  { judul: 'Profil',        langkah: ['Pilih pantangan', 'Simpan'] }
};

// Tombol di langkah terakhir tiap tab: [teks tombol, fungsi yang dipanggil]
const AKSI_AKHIR = {
  label:   ['Cek produk lain', 'resetLabel()'],
  banding: ['Bandingkan lagi', 'resetBanding()'],
  resep:   ['Simpan resep', 'simpanResep()'],
  menu:    ['Selesai', 'selesaiMenu()'],
  profil:  ['Simpan profil', 'simpanProfil()']
};

// ===== 3. State aplikasi =====
const S = {
  user: null,
  modeAuth: 'masuk',
  tab: 'label',
  langkah: { label: 0, banding: 0, resep: 0, menu: 0, profil: 0 },

  // data yang disimpan ke Supabase (nama key = kolom "kind")
  profil: [],
  resep: [],
  menu: {},
  pengaturan: { siap: false },
  kondisi: [],
  prefMenu: { orang: 1, tidakSuka: [], anggaran: 0, punya: [] },
  tubuh: { umur: '', berat: '', tinggi: '', jk: 'p', aktivitas: 'ringan' },
  riwayat: [],

  hari: 0,
  draf: { nama: '', porsi: 1, bahan: [] },
  label: { gula: '', natrium: '', serat: '', jenuh: '', bahan: '' },
  banding: bandingBaru()
};

function bandingBaru() {
  const produkKosong = function () {
    return { nama: '', gula: '', natrium: '', serat: '', jenuh: '', bahan: '' };
  };
  return {
    a: produkKosong(),
    b: produkKosong(),
    kata: { a: '', b: '' },
    status: { a: '', b: '' },
    hasilCari: { a: [], b: [] }
  };
}

// ===== 4. Fungsi bantu =====
const $ = (selector) => document.querySelector(selector);
const angka = (nilai) => Number(nilai) || 0;
const bulat1 = (x) => (x === null || x === undefined || isNaN(x)) ? '' : Math.round(x * 10) / 10;

function esc(teks) {
  return String(teks).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}

function toast(pesan) {
  const el = $('#toast');
  el.textContent = pesan;
  el.style.display = 'block';
  clearTimeout(toast.timer);
  toast.timer = setTimeout(function () {
    el.style.display = 'none';
  }, 4500);
}

// Warna indikator: untuk zat yang makin sedikit makin baik (gula, natrium)
function kelasRendahBagus(nilai, batasBaik, batasSedang) {
  if (nilai < batasBaik) return 'good';
  if (nilai < batasSedang) return 'mid';
  return 'bad';
}

// Warna indikator: untuk zat yang makin banyak makin baik (serat)
function kelasTinggiBagus(nilai, batasBaik, batasSedang) {
  if (nilai >= batasBaik) return 'good';
  if (nilai >= batasSedang) return 'mid';
  return 'bad';
}

function kartuStat(nama, nilai, kelas) {
  return `<div class="stat">${nama}<b class="${kelas || ''}">${nilai}</b></div>`;
}

// Mencari tag (kacang, susu, dll) dari teks daftar bahan
function tagDariTeks(teks, gula, batasGula) {
  const tag = [];
  const kecil = (teks || '').toLowerCase();

  for (const nama in KATA_KUNCI) {
    const ada = KATA_KUNCI[nama].some(function (kata) {
      return kecil.includes(kata);
    });
    if (ada) tag.push(nama);
  }
  if (gula >= batasGula) tag.push('gula');
  return tag;
}

// Mengembalikan pantangan pengguna yang bentrok dengan tag tertentu
function cekPantangan(tag) {
  return S.profil.filter(function (p) {
    return tag.includes(PANTANGAN[p]);
  });
}

// Satuan yang bisa dipilih untuk tiap kolom gizi.
// Satuan pertama adalah satuan dasar yang dipakai untuk menghitung skor.
const SATUAN_GIZI = {
  gula: ['g', 'mg'],
  natrium: ['mg', 'g'],
  serat: ['g', 'mg'],
  jenuh: ['g', 'mg']
};

// Mengubah angka yang diketik ke satuan dasar
function konversiGizi(kolom, teks, satuan) {
  if (teks === '' || isNaN(Number(teks))) return '';

  const n = Number(teks);
  const dasar = SATUAN_GIZI[kolom][0];

  if (satuan === dasar) return n;
  return (dasar === 'g') ? n / 1000 : n * 1000;
}

// Mengambil angka dan satuan yang sedang tampil di kolom
function bacaIsian(obj, kolom) {
  const m = obj.mentah && obj.mentah[kolom];
  if (m && m.hasil === obj[kolom]) return m;

  // Kalau angkanya diisi dari luar (database atau foto), tampilkan satuan dasar
  return { teks: obj[kolom], satuan: SATUAN_GIZI[kolom][0], hasil: obj[kolom] };
}

function ubahGizi(obj, kolom, teks, satuan) {
  if (!obj.mentah) obj.mentah = {};
  const hasil = konversiGizi(kolom, teks, satuan);
  obj.mentah[kolom] = { teks: teks, satuan: satuan, hasil: hasil };
  obj[kolom] = hasil;
}

// Satu kolom isian: kotak angka dan pilihan satuan
function isianGizi(obj, jalur, kolom, judul) {
  const m = bacaIsian(obj, kolom);

  let opsi = '';
  SATUAN_GIZI[kolom].forEach(function (s) {
    const dipilih = (s === m.satuan) ? 'selected' : '';
    opsi += `<option value="${s}" ${dipilih}>${s}</option>`;
  });

  return `
    <div>
      <label>${judul}</label>
      <div class="isian-satuan">
        <input type="number" min="0" step="any" value="${m.teks}"
               oninput="ubahGizi(${jalur}, '${kolom}', this.value, bacaIsian(${jalur}, '${kolom}').satuan)">
        <select aria-label="Satuan ${judul}"
                onchange="ubahGizi(${jalur}, '${kolom}', bacaIsian(${jalur}, '${kolom}').teks, this.value)">
          ${opsi}
        </select>
      </div>
    </div>`;
}

// ===== Kondisi kesehatan khusus =====
// batas: [batasi, hindari] untuk nilai per sajian
// kata: kata di daftar bahan yang ditandai merah
// bahan: nama bahan di fitur Resep yang ditandai
const KONDISI = {
  'Diabetes': {
    saran: 'Batasi yang manis, termasuk sirup, madu, dan susu kental manis.',
    batas: { gula: [5, 10] },
    kata: ['sirup', 'sirop', 'fruktosa', 'glukosa', 'madu', 'kental manis'],
    bahan: ['Gula pasir'],
    tingkatBahan: 'hindari'
  },
  'Hipertensi': {
    saran: 'Batasi yang asin dan tinggi natrium, seperti mi instan, makanan kaleng, dan penyedap.',
    batas: { natrium: [200, 400] },
    kata: ['monosodium', 'msg', 'penyedap'],
    bahan: [],
    tingkatBahan: 'batasi'
  },
  'Gagal ginjal': {
    saran: 'Batasi natrium, kalium, dan fosfor. Aturannya beda tiap tahap, jadi ikuti anjuran dokter atau ahli gizimu.',
    batas: { natrium: [150, 300] },
    kata: ['kalium', 'potasium', 'fosfat', 'phosphate'],
    bahan: ['Pisang', 'Bayam', 'Tomat', 'Kacang tanah'],
    tingkatBahan: 'batasi'
  },
  'Maag kronis': {
    saran: 'Hindari yang pedas, asam, bersoda, dan berkafein, serta gorengan dan makanan bersantan.',
    batas: {},
    kata: ['cabai', 'cabe', 'pedas', 'cuka', 'asam jawa', 'asam sitrat', 'karbonasi', 'kopi', 'kafein', 'cokelat', 'coklat', 'mint'],
    bahan: ['Cabai rawit', 'Jeruk', 'Tomat', 'Santan'],
    tingkatBahan: 'hindari'
  },
  'Celiac / sensitif gluten': {
    saran: 'Hindari semua yang mengandung gandum, terigu, jelai, dan malt.',
    batas: {},
    kata: ['gandum', 'terigu', 'gluten', 'jelai', 'barley', 'ekstrak malt'],
    bahan: ['Roti tawar'],
    tingkatBahan: 'hindari'
  },
  'Kolesterol tinggi': {
    saran: 'Batasi lemak jenuh, gorengan, jeroan, santan, dan mentega.',
    batas: { jenuh: [3, 5] },
    kata: ['lemak babi', 'mentega', 'margarin', 'jeroan', 'minyak sawit', 'santan'],
    bahan: ['Santan', 'Minyak goreng'],
    tingkatBahan: 'batasi'
  },
  'Asam urat': {
    saran: 'Batasi jeroan, emping, sarden, kerang, dan minuman beralkohol.',
    batas: {},
    kata: ['jeroan', 'emping', 'melinjo', 'sarden', 'kerang', 'alkohol'],
    bahan: [],
    tingkatBahan: 'batasi'
  }
};

const NAMA_ZAT = { gula: 'gulanya', natrium: 'natriumnya', jenuh: 'lemak jenuhnya' };
const SATUAN_ZAT = { gula: 'g', natrium: 'mg', jenuh: 'g' };

function namaBahanResep(daftar) {
  return daftar.map(function (b) {
    return DAFTAR_BAHAN[b.index].nama;
  });
}

/*
  Mengecek satu produk atau resep terhadap kondisi yang dipilih pengguna.
  Isi data yang dikirim:
    teks  : daftar bahan dalam bentuk tulisan (dari kemasan)
    nilai : { gula, natrium, jenuh }
    bahan : daftar nama bahan (dari fitur Resep)
  Hasilnya daftar temuan: { kondisi, tingkat, alasan }
*/
function cekKondisi(data) {
  const temuan = [];
  const nilai = data.nilai || {};
  const daftarBahan = data.bahan || [];
  const teks = ((data.teks || '') + ' ' + daftarBahan.join(' ')).toLowerCase();

  function tambah(kondisi, tingkat, alasan) {
    const sudahAda = temuan.some(function (t) {
      return t.kondisi === kondisi && t.alasan === alasan;
    });
    if (!sudahAda) temuan.push({ kondisi: kondisi, tingkat: tingkat, alasan: alasan });
  }

  S.kondisi.forEach(function (nama) {
    const k = KONDISI[nama];
    if (!k) return;

    // 1. Angka gizi melewati batas
    for (const zat in k.batas) {
      const angkaZat = angka(nilai[zat]);
      const batasi = k.batas[zat][0];
      const hindari = k.batas[zat][1];
      const tulis = NAMA_ZAT[zat] + ' ' + bulat1(angkaZat) + ' ' + SATUAN_ZAT[zat];

      if (angkaZat >= hindari) tambah(nama, 'hindari', tulis + ', tergolong tinggi');
      else if (angkaZat >= batasi) tambah(nama, 'batasi', tulis + ', cukup tinggi');
    }

    // 2. Ada kata yang perlu dihindari di daftar bahan
    k.kata.forEach(function (kata) {
      if (teks.includes(kata)) tambah(nama, 'hindari', 'mengandung ' + kata);
    });

    // 3. Ada bahan resep yang kurang cocok
    daftarBahan.forEach(function (bahan) {
      if (k.bahan.includes(bahan)) tambah(nama, k.tingkatBahan, 'ada bahan ' + bahan.toLowerCase());
    });
  });

  return temuan;
}

// Nama kondisi yang sebaiknya dihindari (dipakai untuk menentukan produk yang lebih baik)
function kondisiBentrok(produk) {
  const daftar = [];
  cekKondisi({ teks: produk.bahan, nilai: produk }).forEach(function (t) {
    if (t.tingkat === 'hindari' && !daftar.includes(t.kondisi)) daftar.push(t.kondisi);
  });
  return daftar;
}

// Kotak hasil pengecekan kondisi. Kosong kalau pengguna belum memilih kondisi.
function kotakKondisi(temuan, judul) {
  if (!S.kondisi.length) return '';

  let isi = '';
  if (judul) isi += `<label>${esc(judul)}</label>`;

  if (!temuan.length) {
    return isi + '<div class="note g">Tidak ada yang bentrok dengan kondisi khususmu.</div>';
  }

  temuan.forEach(function (t) {
    const merah = (t.tingkat === 'hindari');
    isi += `
      <div class="note ${merah ? 'r' : 'y'}">
        ${esc(t.kondisi)}: ${merah ? 'sebaiknya dihindari' : 'batasi'}, ${esc(t.alasan)}.
      </div>`;
  });
  return isi;
}

function catatanMedis() {
  if (!S.kondisi.length) return '';
  return '<p class="mut" style="margin-top:12px;">Hasil ini perkiraan, bukan saran medis. Tanyakan ke dokter atau ahli gizi untuk anjuran yang pas untukmu.</p>';
}

// Pantangan dikelompokkan supaya maksudnya jelas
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

function kelompokPantangan() {
  let html = '';

  KELOMPOK_PANTANGAN.forEach(function (kel) {
    let chip = '';
    let arti = '';

    kel.isi.forEach(function (nama) {
      const aktif = S.profil.includes(nama) ? 'on' : '';
      chip += `<button class="chip ${aktif}" onclick="ubahPantangan('${nama}')">${nama}</button>`;

      if (ARTI_PANTANGAN[nama]) {
        arti += `<p class="mut" style="margin:6px 0 0;"><b>${nama}:</b> ${ARTI_PANTANGAN[nama]}</p>`;
      }
    });

    html += `
      <label>${kel.judul}</label>
      <p class="mut" style="margin-bottom:8px;">${kel.keterangan}</p>
      <div class="chips">${chip}</div>
      ${arti}`;
  });

  return html;
}

// ===== Panel kanan =====
// Ringkasan pantangan dan kondisi yang sedang aktif
function panelProfil() {
  let isi = '';

  if (S.profil.length) {
    isi += '<p><b>Pantangan</b></p><div class="chips" style="margin:6px 0 12px;">';
    S.profil.forEach(function (p) {
      isi += `<span class="chip kecil on">${p}</span>`;
    });
    isi += '</div>';
  }

  if (S.kondisi.length) {
    isi += '<p><b>Kondisi khusus</b></p><div class="chips" style="margin:6px 0 12px;">';
    S.kondisi.forEach(function (k) {
      isi += `<span class="chip kecil on">${k}</span>`;
    });
    isi += '</div>';
  }

  if (!isi) isi = '<p>Belum ada yang dipilih.</p>';

  const tombol = (S.tab === 'profil')
    ? ''
    : '<button class="ghost kecil" onclick="pindahTab(\'profil\')">Ubah</button>';

  return `<div class="panel"><h3>Profilmu</h3>${isi}${tombol}</div>`;
}

// Kartu tambahan yang isinya beda di tiap fitur
function panelTambahan() {
  let judul = '';
  let isi = '';

  if (S.tab === 'label') {
    judul = 'Arti warna';
    isi = `
      <p><b class="good">Hijau</b>: aman.</p>
      <p><b class="mid">Kuning</b>: boleh, tapi dibatasi.</p>
      <p><b class="bad">Merah</b>: sebaiknya dihindari.</p>
      <p>Skor 70 ke atas tergolong lumayan sehat.</p>`;

  } else if (S.tab === 'banding') {
    judul = 'Cara menilai';
    isi = '<p>Skor dihitung dari gula, natrium, lemak jenuh, dan serat per 100 g. Produk yang bentrok dengan pantangan atau kondisimu selalu kalah, apa pun skornya.</p>';

  } else if (S.tab === 'resep') {
    judul = 'Bahan yang perlu diperhatikan';

    // gabungan bahan dari pantangan dan kondisi khusus
    const daftar = [];
    DAFTAR_BAHAN.forEach(function (b) {
      const bentrok = b.tag.some(function (t) {
        return S.profil.some(function (p) { return PANTANGAN[p] === t; });
      });
      if (bentrok && !daftar.includes(b.nama)) daftar.push(b.nama);
    });
    S.kondisi.forEach(function (k) {
      KONDISI[k].bahan.forEach(function (b) {
        if (!daftar.includes(b)) daftar.push(b);
      });
    });

    isi = daftar.length
      ? '<p>' + daftar.join(', ') + '.</p>'
      : '<p>Pilih pantangan atau kondisi di Profil, nanti bahan yang perlu dihindari muncul di sini.</p>';

  } else if (S.tab === 'menu') {
    judul = 'Progres minggu ini';
    const terisi = Object.keys(S.menu).filter(function (hari) {
      return S.menu[hari].some(function (resep) { return resep; });
    }).length;
    isi = `<p>${terisi} dari 7 hari sudah ada menunya.</p><p>Resep tersimpan: ${S.resep.length}.</p>`;

  } else if (S.tab === 'profil') {
    judul = 'Kenapa ini penting';
    isi = '<p>Profilmu dipakai di semua fitur: Cek Label, Bandingkan, dan Resep otomatis memberi peringatan kalau ada yang tidak cocok.</p>';
  }

  return `<div class="panel"><h3>${judul}</h3>${isi}</div>`;
}

// ===== 5. Simpan dan muat data (Supabase) =====
async function muatData() {
  const { data, error } = await db.from('nutri_data').select('kind, data');

  // kalau gagal, simpan pesannya supaya bisa ditampilkan
  S.gagalMuat = error ? error.message : '';

  (data || []).forEach(function (baris) {
    S[baris.kind] = baris.data;
  });
  render();
}

async function simpan(jenis) {
  const { error } = await db.from('nutri_data').upsert({
    user_id: S.user.id,
    kind: jenis,
    data: S[jenis]
  });
  if (error) toast('Gagal menyimpan: ' + error.message);
}

function catatRiwayat(p) {
  const baru = {
    nama: p.nama || 'Produk tanpa nama',
    gula: p.gula,
    natrium: p.natrium,
    tanggal: new Date().toLocaleDateString('id-ID')
  };
  const lama = (S.riwayat || []).filter(r => r.nama !== baru.nama || baru.nama === 'Produk tanpa nama');
  S.riwayat = [baru].concat(lama).slice(0, 5);
  simpan('riwayat');
}

function panelRiwayat() {
  if (!S.riwayat || !S.riwayat.length) return '';
  const isi = S.riwayat.map(r =>
    `<p><b>${esc(r.nama)}</b><br>Gula ${angka(r.gula)} g, natrium ${angka(r.natrium)} mg<br><small>${esc(r.tanggal)}</small></p>`
  ).join('');
  return `<div class="panel"><h3>Riwayat</h3>${isi}</div>`;
}

// ===== 6. Masuk, daftar, keluar =====
async function submitAuth() {
  const email = $('#email').value.trim();
  const sandi = $('#sandi').value;

  if (!email || sandi.length < 6) {
    return toast('Isi email dan kata sandi (minimal 6 karakter)');
  }

  let hasil;
  if (S.modeAuth === 'masuk') {
    hasil = await db.auth.signInWithPassword({ email: email, password: sandi });
  } else {
    hasil = await db.auth.signUp({ email: email, password: sandi });
  }

  if (hasil.error) {
    const pesan = hasil.error.message;
    if (pesan.includes('Invalid login')) return toast('Email atau kata sandi salah');
    if (pesan.includes('already registered')) return toast('Email ini sudah terdaftar, silakan masuk');
    return toast(pesan);
  }
  if (!hasil.data.session) {
    return toast('Cek emailmu untuk konfirmasi, lalu masuk.');
  }

  S.user = hasil.data.user;
  muatData();
}

function gantiModeAuth() {
  S.modeAuth = (S.modeAuth === 'masuk') ? 'daftar' : 'masuk';
  render();
}

async function keluar() {
  await db.auth.signOut();
  S.user = null;
  S.profil = [];
  S.resep = [];
  S.menu = {};
  S.pengaturan = { siap: false };
  S.kondisi = [];
  S.riwayat = [];
  S.prefMenu = { orang: 1, tidakSuka: [] };
  render();
}

// ===== 7. Fitur: Cek Label =====
function skorLabel() {
  const l = S.label;
  let skor = 100;
  skor -= Math.min(40, angka(l.gula) * 2.5);
  skor -= Math.min(30, angka(l.natrium) / 20);
  skor -= Math.min(20, angka(l.jenuh) * 3);
  skor += Math.min(15, angka(l.serat) * 3);
  return Math.round(Math.max(0, Math.min(100, skor)));
}

function labelLangkah1() {
  const kolom = [
    ['gula', 'Gula'],
    ['natrium', 'Natrium'],
    ['serat', 'Serat'],
    ['jenuh', 'Lemak jenuh']
  ];

  let isian = '';
  kolom.forEach(function (k) {
    isian += isianGizi(S.label, 'S.label', k[0], k[1]);
  });

  return `
    <h2>Nilai gizi per sajian</h2>
    <p class="mut">Lihat tabel Informasi Nilai Gizi di kemasan. Pilih satuan sesuai yang tertulis di sana, nanti dikonversi otomatis. Kosongkan kalau tidak ada.</p>
    <div class="grid">${isian}</div>`;
}

function labelLangkah2() {
  return `
    <h2>Daftar bahan</h2>
    <p class="mut">Ketik bahan seperti yang tertulis di kemasan, supaya pantanganmu bisa dicek.</p>
    <textarea rows="6" placeholder="Contoh: tepung terigu, gula, kacang tanah, susu bubuk"
              oninput="S.label.bahan = this.value">${esc(S.label.bahan)}</textarea>`;
}

function labelLangkah3() {
  const skor = skorLabel();
  const l = S.label;

  let keterangan = 'Sebaiknya dibatasi';
  if (skor >= 70) keterangan = 'Lumayan sehat';
  else if (skor >= 40) keterangan = 'Hati-hati';

  const tag = tagDariTeks(l.bahan, angka(l.gula), 10);
  const bentrok = cekPantangan(tag);

  let catatan;
  if (bentrok.length) {
    catatan = `<div class="note r">Tidak cocok dengan pantanganmu: ${bentrok.join(', ')}</div>`;
  } else if (S.profil.length && !l.bahan.trim()) {
  catatan = `<div class="note y">Komposisi belum diisi, jadi pantangan belum bisa dicek.</div>`;
  } else if (S.profil.length) {
  catatan = `<div class="note g">Tidak ditemukan bahan pantangan di teks yang diisi. Tetap cek kemasan.</div>`;
  } else {
    catatan = `<div class="note y">Kamu belum mengisi profil pantangan, jadi bahan belum dicek.</div>`;
  }

  return `
    <div class="score"><b>${skor}</b><span>${keterangan}</span></div>
    <div class="stats">
      ${kartuStat('Gula', angka(l.gula) + ' g', kelasRendahBagus(angka(l.gula), 5, 10))}
      ${kartuStat('Natrium', angka(l.natrium) + ' mg', kelasRendahBagus(angka(l.natrium), 200, 400))}
      ${kartuStat('Serat', angka(l.serat) + ' g', kelasTinggiBagus(angka(l.serat), 3, 1.5))}
    </div>
    ${catatan}
    ${kotakKondisi(cekKondisi({ teks: l.bahan, nilai: { gula: l.gula, natrium: l.natrium, jenuh: l.jenuh } }))}
    ${catatanMedis()}`;
}

function resetLabel() {
  S.label = { gula: '', natrium: '', serat: '', jenuh: '', bahan: '' };
  S.langkah.label = 0;
  render();
}

// ===== 8. Fitur: Bandingkan Produk =====

// Skor per 100 gram, hanya perkiraan untuk membandingkan dua produk
function skorBanding(p) {
  let skor = 100;
  skor -= Math.min(40, angka(p.gula) * 2);
  skor -= Math.min(30, angka(p.natrium) / 30);
  skor -= Math.min(20, angka(p.jenuh) * 2.5);
  skor += Math.min(15, angka(p.serat) * 3);
  return Math.round(Math.max(0, Math.min(100, skor)));
}

function setStatus(k, teks) {
  S.banding.status[k] = teks;
  const el = $('#status-' + k);
  if (el) el.textContent = teks;
}

// Cari produk di Open Food Facts berdasarkan nama merek
async function cariProduk(k) {
  const kata = S.banding.kata[k].trim();
  if (!kata) return toast('Ketik nama produknya dulu');

  const kunci = 'cari:' + kata.toLowerCase();

  // 1. pakai simpanan kalau kata ini sudah pernah berhasil dicari
  try {
    const simpanan = JSON.parse(localStorage.getItem(kunci));
    if (simpanan && simpanan.length) {
      S.banding.hasilCari[k] = simpanan;
      S.banding.status[k] = 'Pilih yang paling cocok:';
      return render();
    }
  } catch (e) {}

  setStatus(k, 'Mencari...');

  const alamat = 'https://world.openfoodfacts.org/cgi/search.pl'
    + '?search_simple=1&action=process&json=1&page_size=6'
    + '&fields=product_name,brands,nutriments,ingredients_text'
    + '&search_terms=' + encodeURIComponent(kata);

  try {
    // 2. coba maksimal 3 kali
    let data;
    for (let coba = 1; coba <= 3; coba++) {
      try {
        const respon = await fetch(alamat);
        if (!respon.ok) throw new Error('HTTP ' + respon.status);
        data = await respon.json();
        break;
      } catch (err) {
        if (coba === 3) throw err;
        await new Promise(r => setTimeout(r, coba * 1500));
      }
    }

    S.banding.hasilCari[k] = (data.products || [])
      .filter(p => p.product_name)
      .map(p => {
        const m = p.nutriments || {};
        let natrium = null;
        if (m.sodium_100g != null) natrium = m.sodium_100g * 1000;
        else if (m.salt_100g != null) natrium = (m.salt_100g / 2.5) * 1000;

        const merek = p.brands ? p.brands.split(',')[0] + ' ' : '';
        return {
          nama: merek + p.product_name,
          gula: bulat1(m.sugars_100g),
          natrium: bulat1(natrium),
          serat: bulat1(m.fiber_100g),
          jenuh: bulat1(m['saturated-fat_100g']),
          bahan: p.ingredients_text || ''
        };
      });

    // 3. simpan hasil yang berhasil
    if (S.banding.hasilCari[k].length) {
      try {
        localStorage.setItem(kunci, JSON.stringify(S.banding.hasilCari[k]));
      } catch (e) {}
    }

    S.banding.status[k] = S.banding.hasilCari[k].length
      ? 'Pilih yang paling cocok:'
      : 'Produk tidak ditemukan. Coba kata kunci lain, foto label, atau isi manual.';
  } catch (e) {
    S.banding.status[k] = 'Database produk sedang sibuk. Coba lagi sebentar, atau foto label / isi manual.';
  }
  render();
}

function pilihProduk(k, i) {
  S.banding[k] = Object.assign({}, S.banding.hasilCari[k][i]);
  S.banding.status[k] = 'Terisi dari database. Cek lagi angkanya ya.';
  catatRiwayat(S.banding[k]);
  render();
}

// Memperjelas foto sebelum dibaca: diperkecil atau diperbesar, hitam putih, kontras dinaikkan
function siapkanGambar(file) {
  return new Promise(function (selesai, gagal) {
    const gambar = new Image();

    gambar.onload = function () {
      let skala = 1;
      if (gambar.width > 2000) skala = 2000 / gambar.width;
      else if (gambar.width < 1400) skala = Math.min(2, 1400 / gambar.width);

      const kanvas = document.createElement('canvas');
      kanvas.width = Math.round(gambar.width * skala);
      kanvas.height = Math.round(gambar.height * skala);

      const g = kanvas.getContext('2d');
      g.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);

      const piksel = g.getImageData(0, 0, kanvas.width, kanvas.height);
      const d = piksel.data;
      for (let i = 0; i < d.length; i += 4) {
        const abu = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
        const tegas = Math.max(0, Math.min(255, (abu - 128) * 1.4 + 128));
        d[i] = tegas;
        d[i + 1] = tegas;
        d[i + 2] = tegas;
      }
      g.putImageData(piksel, 0, 0);

      URL.revokeObjectURL(gambar.src);
      selesai(kanvas);
    };

    gambar.onerror = function () {
      gagal(new Error('Gambar tidak bisa dibuka'));
    };
    gambar.src = URL.createObjectURL(file);
  });
}

// Membaca teks dari satu foto. Kalau nanti mau pakai AI, cukup ganti fungsi ini.
async function bacaTeksDariFoto(file) {
  const gambar = await siapkanGambar(file);
  const worker = await Tesseract.createWorker('ind+eng');

  try {
    // mode 6: foto dianggap satu blok teks, cocok untuk tabel gizi
    await worker.setParameters({ tessedit_pageseg_mode: '6' });
    const hasil = await worker.recognize(gambar);
    return hasil.data.text;
  } finally {
    await worker.terminate();
  }
}

// Mengambil daftar bahan dan pernyataan alergen dari teks hasil baca
function ambilBahan(teksAsli) {
  const satuBaris = teksAsli.replace(/\s*\n\s*/g, ' ');
  let bahan = '';

  const komposisi = satuBaris.match(/(?:komposisi|bahan[- ]bahan|ingredients?)\s*:?\s*(.+)/i);
  if (komposisi) {
    // potong di bagian yang sudah bukan daftar bahan
    const batas = /\b(?:diproduksi|produksi|netto|berat bersih|kedaluwarsa|kadaluwarsa|expired|best before|bpom|no\.? ?reg)\b/i;
    bahan = komposisi[1].split(batas)[0];
  }

  const alergen = satuBaris.match(/(?:dapat\s+)?mengandung\s*:?\s*[^.]{3,120}/gi);
  if (alergen) bahan += ' ' + alergen.join(' ');

  return bahan.trim();
}

// Mengisi data produk dari teks hasil baca
function isiProdukDariTeks(produk, teksAsli) {
  const teks = teksAsli.toLowerCase().replace(/,/g, '.');

  const pola = {
    gula:    /(?:gula|sugars?)[^\d\n]{0,25}(\d+(?:\.\d+)?)\s*(mg|g)\b/,
    natrium: /(?:natrium|sodium)[^\d\n]{0,25}(\d+(?:\.\d+)?)\s*(mg|g)\b/,
    serat:   /(?:serat|fib(?:er|re))[^\d\n]{0,25}(\d+(?:\.\d+)?)\s*(mg|g)\b/,
    jenuh:   /(?:lemak jenuh|saturated)[^\d\n]{0,25}(\d+(?:\.\d+)?)\s*(mg|g)\b/
  };

  for (const kolom in pola) {
    const cocok = teks.match(pola[kolom]);
    if (cocok) ubahGizi(produk, kolom, cocok[1], cocok[2]);
  }

  const bahan = ambilBahan(teksAsli);
  if (bahan) produk.bahan = bahan;
}

// Apakah produk sudah punya data (dari foto, pencarian, atau isian manual)
function punyaData(produk) {
  const adaAngka = ['gula', 'natrium', 'serat', 'jenuh'].some(function (kolom) {
    return produk[kolom] !== '' && produk[kolom] !== undefined;
  });
  return adaAngka || (produk.bahan || '').trim() !== '';
}

// Baca satu foto atau lebih untuk satu produk
async function bacaFoto(k, daftarFile) {
  const berkas = Array.from(daftarFile || []);
  if (!berkas.length) return;

  try {
    let teks = '';
    for (let i = 0; i < berkas.length; i++) {
      setStatus(k, 'Membaca foto ' + (i + 1) + ' dari ' + berkas.length + '. Pertama kali bisa agak lama.');
      teks += '\n' + await bacaTeksDariFoto(berkas[i]);
    }

    isiProdukDariTeks(S.banding[k], teks);
    if (punyaData(S.banding[k])) catatRiwayat(S.banding[k]);
    S.banding.status[k] = punyaData(S.banding[k])
      ? 'Foto terbaca. Kalau ada angka yang meleset, buka Perbaiki hasil bacaan.'
      : 'Foto belum terbaca jelas. Coba foto yang lebih terang dan tegak lurus, atau isi manual.';
  } catch (e) {
    S.banding.status[k] = 'Foto gagal dibaca. Coba lagi atau isi manual.';
  }
  render();
}

// Hasil bacaan beserta pengecekan langsung dengan profil pengguna
function ringkasProduk(k) {
  const p = S.banding[k];
  if (!punyaData(p)) return '';

  const bentrok = cekPantangan(tagDariTeks(p.bahan, angka(p.gula), 10));

  let cek = '';
  if (bentrok.length) {
    cek = `<div class="note r">Tidak cocok dengan pantanganmu: ${bentrok.join(', ')}</div>`;
  } else if (S.profil.length && !(p.bahan || '').trim()) {
  cek = '<div class="note y">Komposisi tidak terbaca, jadi pantangan belum bisa dicek. Lihat kemasannya langsung.</div>';
} else if (S.profil.length) {
  cek = '<div class="note g">Tidak ditemukan bahan pantangan di teks yang terbaca. Tetap cek kemasan.</div>';
}

  return `
    <div class="stats" style="margin-top:16px;">
      ${kartuStat('Gula', angka(p.gula) + ' g', '')}
      ${kartuStat('Natrium', angka(p.natrium) + ' mg', '')}
      ${kartuStat('Serat', angka(p.serat) + ' g', '')}
      ${kartuStat('Lemak jenuh', angka(p.jenuh) + ' g', '')}
    </div>
    ${cek}
    ${infoGulaLain(p.bahan)}
    ${kotakKondisi(cekKondisi({ teks: p.bahan, nilai: p }))}`;
}

// Form yang sama dipakai untuk produk pertama (a) dan kedua (b)
function formProduk(k) {
  const p = S.banding[k];
  const urutan = (k === 'a') ? 'pertama' : 'kedua';

  const kolom = [
    ['gula', 'Gula'],
    ['natrium', 'Natrium'],
    ['serat', 'Serat'],
    ['jenuh', 'Lemak jenuh']
  ];
  let isian = '';
  kolom.forEach(function (c) {
    isian += isianGizi(p, 'S.banding.' + k, c[0], c[1]);
  });

  let daftarCari = '';
  S.banding.hasilCari[k].forEach(function (r, i) {
    daftarCari += `
      <div class="row">
        <span>${esc(r.nama)}</span>
        <button class="pilih" onclick="pilihProduk('${k}', ${i})">Pilih</button>
      </div>`;
  });

  return `
    <h2>Produk ${urutan}</h2>
    <p class="mut">Foto kemasannya, sisanya otomatis: angka gizi dibaca, lalu langsung dicek dengan pantangan dan kondisimu.</p>

    <label class="unggah" for="foto-${k}">
      <b>Ambil atau pilih foto label</b>
      <span>Tabel gizi dan komposisi. Boleh lebih dari satu foto.</span>
    </label>
    <input id="foto-${k}" class="sembunyi" type="file" accept="image/*" multiple
           onchange="bacaFoto('${k}', this.files)">
    <p id="status-${k}" class="mut" style="margin-top:10px;">${S.banding.status[k]}</p>

    <label>Nama produk (opsional, supaya mudah dibedakan)</label>
    <input value="${esc(p.nama)}" oninput="S.banding.${k}.nama = this.value">

    ${ringkasProduk(k)}

    <div class="atau">atau cari lewat nama merek</div>
    <div style="display:flex; gap:8px;">
      <input placeholder="Contoh: Indomie goreng" value="${esc(S.banding.kata[k])}"
             oninput="S.banding.kata.${k} = this.value"
             onkeydown="if (event.key === 'Enter') cariProduk('${k}')">
      <button class="ghost" onclick="cariProduk('${k}')">Cari</button>
    </div>
    ${daftarCari}

    <details class="perbaiki">
      <summary>${punyaData(p) ? 'Perbaiki hasil bacaan' : 'Isi manual'}</summary>
      <div class="grid">${isian}</div>
      <label>Bahan</label>
      <textarea rows="3" oninput="S.banding.${k}.bahan = this.value">${esc(p.bahan)}</textarea>
    </details>`;
}

function bandingLangkah1() { return formProduk('a'); }
function bandingLangkah2() { return formProduk('b'); }

function bandingLangkah3() {
  const A = S.banding.a;
  const B = S.banding.b;
  const skorA = skorBanding(A);
  const skorB = skorBanding(B);
  const bentrokA = cekPantangan(tagDariTeks(A.bahan, angka(A.gula), 10)).concat(kondisiBentrok(A));
  const bentrokB = cekPantangan(tagDariTeks(B.bahan, angka(B.gula), 10)).concat(kondisiBentrok(B));

  // Menentukan pemenang: yang lebih sedikit bentrok pantangan dulu, baru skor
  let menang = null;
  if (bentrokA.length !== bentrokB.length) {
    menang = (bentrokA.length < bentrokB.length) ? 'a' : 'b';
  } else if (skorA !== skorB) {
    menang = (skorA > skorB) ? 'a' : 'b';
  }

  // Alasan: bagian mana yang lebih unggul dari produk pemenang
  const alasan = [];
  if (menang) {
    const W = S.banding[menang];
    const K = S.banding[menang === 'a' ? 'b' : 'a'];
    const bandingkan = [
      ['gula', 'gulanya lebih rendah', false, 'g'],
      ['natrium', 'natriumnya lebih rendah', false, 'mg'],
      ['jenuh', 'lemak jenuhnya lebih rendah', false, 'g'],
      ['serat', 'seratnya lebih tinggi', true, 'g']
    ];
    bandingkan.forEach(function (b) {
      const selisih = b[2]
        ? angka(W[b[0]]) - angka(K[b[0]])
        : angka(K[b[0]]) - angka(W[b[0]]);
      if (selisih > 0) alasan.push(b[1] + ' (' + bulat1(selisih) + ' ' + b[3] + ')');
    });
  }

  const kartu = function (p, skor, bentrok) {
    const peringatan = bentrok.length
      ? `<small class="bad">Bentrok: ${bentrok.join(', ')}</small>`
      : '';
    return `
      <div class="score" style="margin:0; padding:14px;">
        <span>${esc(p.nama || 'Produk')}</span>
        <b style="font-size:40px;">${skor}</b>
        ${peringatan}
      </div>`;
  };

  let kesimpulan;
  if (menang) {
    const pemenang = S.banding[menang];
    kesimpulan = 'Pilih ' + esc(pemenang.nama || 'produk ini') + '.';
    if (bentrokA.length !== bentrokB.length) kesimpulan += ' Lebih sesuai dengan pantangan dan kondisimu.';
    if (alasan.length) kesimpulan += ' Alasannya: ' + alasan.join(', ') + '.';
  } else {
    kesimpulan = 'Skor kedua produk sama. Pilih sesuai seleramu.';
  }

  const baris = [
    ['Gula (g)', 'gula'],
    ['Natrium (mg)', 'natrium'],
    ['Serat (g)', 'serat'],
    ['Lemak jenuh (g)', 'jenuh']
  ];
  let tabel = '';
  baris.forEach(function (b) {
    tabel += `
      <div class="row">
        <b>${angka(A[b[1]])}</b>
        <span class="mut" style="margin:0;">${b[0]}</span>
        <b>${angka(B[b[1]])}</b>
      </div>`;
  });

  return `
    <div class="grid">${kartu(A, skorA, bentrokA)}${kartu(B, skorB, bentrokB)}</div>
    <div class="note ${menang ? 'g' : 'y'}">${kesimpulan}</div>
    ${kotakKondisi(cekKondisi({ teks: A.bahan, nilai: A }), A.nama || 'Produk pertama')}
    ${kotakKondisi(cekKondisi({ teks: B.bahan, nilai: B }), B.nama || 'Produk kedua')}
    ${catatanMedis()}
    <div style="margin-top:12px;">${tabel}</div>
    <p class="mut" style="margin-top:12px;">Skor adalah perkiraan dari angka per 100 g, bukan penilaian medis.</p>`;
}

function resetBanding() {
  S.banding = bandingBaru();
  S.langkah.banding = 0;
  render();
}

// ===== 9. Fitur: Resep =====
function hitungGizi(bahan, porsi) {
  const total = { kalori: 0, protein: 0, karbo: 0, lemak: 0, gula: 0 };
  bahan.forEach(function (b) {
    const f = DAFTAR_BAHAN[b.index];
    const faktor = b.gram / 100 / porsi;
    for (const zat in total) {
      total[zat] += f[zat] * faktor;
    }
  });
  return total;
}

function resepLangkah1() {
  let tersimpan = '';
  if (S.resep.length) {
    tersimpan = '<label>Resep tersimpan</label>';
    S.resep.forEach(function (r, i) {
      tersimpan += `
        <div class="row">${esc(r.nama)}
          <button onclick="hapusResep(${i})">Hapus</button>
        </div>`;
    });
  }

  return `
    <h2>Mau masak apa?</h2>
    <label>Nama resep</label>
    <input value="${esc(S.draf.nama)}" placeholder="Contoh: Nasi tempe orek"
           oninput="S.draf.nama = this.value">
    <label>Jumlah porsi</label>
    <input type="number" min="1" value="${S.draf.porsi}"
           oninput="S.draf.porsi = Math.max(1, Number(this.value) || 1)">
    ${tersimpan}`;
}

function resepLangkah2() {
  let opsi = '';
  DAFTAR_BAHAN.forEach(function (b, i) {
    opsi += `<option value="${i}">${b.nama}</option>`;
  });

  let daftar = '';
  S.draf.bahan.forEach(function (b, i) {
    daftar += `
      <div class="row">${DAFTAR_BAHAN[b.index].nama} · ${b.gram} g
        <button onclick="hapusBahan(${i})">Hapus</button>
      </div>`;
  });
  if (!daftar) daftar = '<p class="mut" style="margin-top:14px;">Belum ada bahan.</p>';

  return `
    <h2>Tambah bahan</h2>
    <div class="grid">
      <div>
        <label>Bahan</label>
        <select id="pilih-bahan">${opsi}</select>
      </div>
      <div>
        <label>Berat (gram)</label>
        <input id="gram-bahan" type="number" min="1" placeholder="100">
      </div>
    </div>
    <button class="ghost full" onclick="tambahBahan()">Tambah bahan</button>
    ${daftar}`;
}

function resepLangkah3() {
  const gizi = hitungGizi(S.draf.bahan, S.draf.porsi);

  // kumpulkan tag dari semua bahan, plus gula per porsi
  let tag = [];
  S.draf.bahan.forEach(function (b) {
    tag = tag.concat(DAFTAR_BAHAN[b.index].tag);
  });
  if (gizi.gula >= 10) tag.push('gula');
  const bentrok = cekPantangan(tag);

  const peringatan = bentrok.length
    ? `<div class="note r">Resep ini bentrok dengan: ${bentrok.join(', ')}</div>`
    : '';

  return `
    <h2>${esc(S.draf.nama) || 'Resepmu'}</h2>
    <p class="mut">Gizi per porsi, dari ${S.draf.porsi} porsi.</p>
    <div class="score"><b>${Math.round(gizi.kalori)}</b><span>kkal</span></div>
    <div class="stats">
      ${kartuStat('Protein', gizi.protein.toFixed(1) + ' g')}
      ${kartuStat('Karbo', gizi.karbo.toFixed(1) + ' g')}
      ${kartuStat('Lemak', gizi.lemak.toFixed(1) + ' g')}
      ${kartuStat('Gula', gizi.gula.toFixed(1) + ' g')}
    </div>
    ${peringatan}
    ${kotakKondisi(cekKondisi({ nilai: { gula: gizi.gula }, bahan: namaBahanResep(S.draf.bahan) }))}
    ${catatanMedis()}`;
}

// tujuan tombol "Pakai di menu": hari dan waktu makan yang dipilih
const tujuanMenu = { hari: 0, waktu: 1 };

function resepCari() {
  const punya = S.prefMenu.punya || [];
  const semua = semuaResep();

  // bahan yang ada di rumah (sama dengan yang di Menu Mingguan)
  let chip = '';
  DAFTAR_BAHAN.forEach(function (b) {
    if (b.nama === 'Minyak goreng' || b.nama === 'Gula pasir') return;
    const aktif = punya.includes(b.nama) ? 'on' : '';
    chip += `<button class="chip ${aktif}" onclick="ubahPunya('${b.nama}')">${b.nama}</button>`;
  });

  // resep yang bentrok pantangan atau kondisi tidak ditampilkan
  const daftar = [];
  let disembunyikan = 0;
  semua.forEach(function (r) {
    if (nilaiResep(r) < 0) { disembunyikan++; return; }
    const kurang = namaBahanResep(r.bahan).filter(function (n) {
      return !punya.includes(n) && n !== 'Minyak goreng';   // minyak dianggap selalu ada
    });
    daftar.push({ resep: r, kurang: kurang, gizi: hitungGizi(r.bahan, r.porsi), harga: hargaResep(r) });
  });

  // yang paling sedikit kurang bahan di atas, lalu yang paling murah
  daftar.sort(function (a, b) {
    const selisih = punya.length ? a.kurang.length - b.kurang.length : 0;
    return selisih || (a.harga - b.harga);
  });

  let kartu = '';
  daftar.forEach(function (d) {
    const r = d.resep;
    let status = '';
    if (punya.length) {
      status = d.kurang.length === 0
        ? '<small>Semua bahan sudah ada, bisa langsung dibuat</small>'
        : `<small>Kurang: ${d.kurang.join(', ')}</small>`;
    }
    kartu += `
      <div class="menu-hari">
        <h3>${esc(r.nama)}</h3>
        ${status}
        <p class="kalori">${Math.round(d.gizi.kalori)} kkal, protein ${Math.round(d.gizi.protein)} g, Rp${Math.round(d.harga).toLocaleString('id-ID')} per porsi</p>
        <button class="ghost kecil" onclick="pakaiDiMenu(${semua.indexOf(r)})">Pakai di menu</button>
      </div>`;
  });

  let opsiHari = '';
  HARI.forEach(function (h, i) {
    opsiHari += `<option value="${i}" ${i === tujuanMenu.hari ? 'selected' : ''}>${h}</option>`;
  });
  let opsiWaktu = '';
  WAKTU_MAKAN.forEach(function (w, i) {
    opsiWaktu += `<option value="${i}" ${i === tujuanMenu.waktu ? 'selected' : ''}>${w}</option>`;
  });

  const catatan = disembunyikan
    ? `<div class="note y">${disembunyikan} resep disembunyikan karena tidak cocok dengan pantangan, kondisi, atau bahan yang tidak kamu suka.</div>`
    : '';

  return `
    <h2>Mau masak apa?</h2>
    <p class="mut">Centang bahan yang ada di rumah, resep yang paling pas muncul paling atas.</p>
    <div class="chips">${chip}</div>

    <label>Kalau kamu tekan "Pakai di menu", resepnya masuk ke</label>
    <div class="grid">
      <select onchange="tujuanMenu.hari = Number(this.value)">${opsiHari}</select>
      <select onchange="tujuanMenu.waktu = Number(this.value)">${opsiWaktu}</select>
    </div>
    ${catatan}
    <div class="menu-grid">${kartu || '<p class="mut">Belum ada resep yang cocok.</p>'}</div>
    <button class="ghost full" onclick="lanjut()">Buat resep sendiri</button>`;
}

// memasukkan resep ke slot menu mingguan yang dipilih
function pakaiDiMenu(i) {
  const resep = semuaResep()[i];
  const hari = tujuanMenu.hari;
  const waktu = tujuanMenu.waktu;
  if (!S.menu[hari]) S.menu[hari] = ['', '', ''];
  S.menu[hari][waktu] = resep.nama;
  simpan('menu');
  toast(resep.nama + ' masuk ke menu ' + HARI[hari] + ', ' + WAKTU_MAKAN[waktu].toLowerCase());
}

function tambahBahan() {
  const gram = Number($('#gram-bahan').value);
  if (!gram) return toast('Isi beratnya dulu');
  S.draf.bahan.push({ index: Number($('#pilih-bahan').value), gram: gram });
  render();
}

function hapusBahan(i) {
  S.draf.bahan.splice(i, 1);
  render();
}

function simpanResep() {
  S.resep.push({
    nama: S.draf.nama.trim(),
    porsi: S.draf.porsi,
    bahan: S.draf.bahan
  });
  simpan('resep');
  S.draf = { nama: '', porsi: 1, bahan: [] };
  S.langkah.resep = 0;
  toast('Resep tersimpan');
  render();
}

function hapusResep(i) {
    if (!confirm('Hapus resep ini?')) return;
  S.resep.splice(i, 1);
  simpan('resep');
  render();
}

// ===== 10. Fitur: Menu Mingguan =====
const WAKTU_KODE = ['sarapan', 'siang', 'malam'];

// Resep bawaan. Isi bahan: [nama bahan, gram per porsi]
const RESEP_BAWAAN = [
  { nama: 'Nasi telur dadar bayam',  waktu: 'sarapan', bahan: [['Nasi putih', 150], ['Telur', 60], ['Bayam', 50], ['Minyak goreng', 5]] },
  { nama: 'Roti telur tomat',        waktu: 'sarapan', bahan: [['Roti tawar', 60], ['Telur', 60], ['Tomat', 50], ['Minyak goreng', 3]] },
  { nama: 'Nasi tempe orek wortel',  waktu: 'sarapan', bahan: [['Nasi putih', 150], ['Tempe', 60], ['Wortel', 30], ['Minyak goreng', 5]] },
  { nama: 'Pisang dan susu',         waktu: 'sarapan', bahan: [['Pisang', 100], ['Susu sapi', 200]] },
  { nama: 'Bubur ayam wortel',       waktu: 'sarapan', bahan: [['Nasi putih', 100], ['Dada ayam', 50], ['Wortel', 30]] },

  { nama: 'Nasi ayam tumis sayur',   waktu: 'siang', bahan: [['Nasi putih', 150], ['Dada ayam', 100], ['Wortel', 50], ['Bayam', 50], ['Minyak goreng', 8]] },
  { nama: 'Nasi pecel tahu',         waktu: 'siang', bahan: [['Nasi putih', 150], ['Tahu', 100], ['Bayam', 60], ['Kacang tanah', 30]] },
  { nama: 'Nasi ikan bakar tomat',   waktu: 'siang', bahan: [['Nasi putih', 150], ['Ikan', 100], ['Tomat', 50]] },
  { nama: 'Nasi tahu tempe sayur',   waktu: 'siang', bahan: [['Nasi putih', 150], ['Tahu', 80], ['Tempe', 60], ['Wortel', 40], ['Minyak goreng', 8]] },
  { nama: 'Nasi telur balado',       waktu: 'siang', bahan: [['Nasi putih', 150], ['Telur', 120], ['Cabai rawit', 15], ['Tomat', 50], ['Minyak goreng', 8]] },

  { nama: 'Sup ayam wortel tomat',   waktu: 'malam', bahan: [['Dada ayam', 100], ['Wortel', 60], ['Tomat', 40], ['Nasi putih', 100]] },
  { nama: 'Tumis tahu bayam',        waktu: 'malam', bahan: [['Tahu', 100], ['Bayam', 80], ['Nasi putih', 120], ['Minyak goreng', 5]] },
  { nama: 'Ikan kuah tomat',         waktu: 'malam', bahan: [['Ikan', 100], ['Tomat', 80], ['Nasi putih', 120]] },
  { nama: 'Opor ayam sederhana',     waktu: 'malam', bahan: [['Dada ayam', 100], ['Santan', 60], ['Nasi putih', 120]] },
  { nama: 'Tempe tumis wortel',      waktu: 'malam', bahan: [['Tempe', 100], ['Wortel', 60], ['Nasi putih', 120], ['Minyak goreng', 6]] }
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
  // buang resep yang bahannya tidak ditemukan di daftar bahan
  return r.bahan.every(function (b) { return b.index >= 0; });
});

// Resep bawaan digabung dengan resep buatan pengguna
function semuaResep() {
  return RESEP_BAWAAN.concat(S.resep);
}

function cariResep(nama) {
  return semuaResep().find(function (r) { return r.nama === nama; });
}

function adaMenu() {
  return Object.values(S.menu).some(function (m) {
    return m.some(function (nama) { return nama; });
  });
}

/*
  Menilai satu resep untuk pengguna ini.
  -1  : tidak boleh dipakai (bentrok pantangan, kondisi, atau tidak disukai)
  0+  : jumlah catatan "batasi", makin kecil makin baik
*/
function nilaiResep(resep) {
  const gizi = hitungGizi(resep.bahan, resep.porsi);
  const nama = namaBahanResep(resep.bahan);

  let tag = [];
  resep.bahan.forEach(function (b) {
    tag = tag.concat(DAFTAR_BAHAN[b.index].tag);
  });
  if (gizi.gula >= 10) tag.push('gula');

  if (cekPantangan(tag).length) return -1;

  const tidakDisukai = nama.some(function (n) {
    return S.prefMenu.tidakSuka.includes(n);
  });
  if (tidakDisukai) return -1;

  const temuan = cekKondisi({ nilai: { gula: gizi.gula }, bahan: nama });
  const harusDihindari = temuan.some(function (t) { return t.tingkat === 'hindari'; });
  if (harusDihindari) return -1;

  return temuan.length;
}

// Memilih satu resep untuk satu waktu makan (j: 0 sarapan, 1 siang, 2 malam)
function pilihResep(j, pemakaian, kecuali) {
  const kandidat = [];
  const bagian = [0.25, 0.4, 0.35][j];   // jatah kalori dan uang untuk sarapan, siang, malam
  const target = targetKalori() * bagian;
  const anggaran = (S.prefMenu.anggaran || 0) * bagian;
  const punya = S.prefMenu.punya || [];

  semuaResep().forEach(function (r) {
    // resep bawaan hanya untuk waktu makannya, resep buatan sendiri boleh di mana saja
    if (r.bawaan && r.waktu !== WAKTU_KODE[j]) return;
    if (r.nama === kecuali) return;

    const nilai = nilaiResep(r);
    if (nilai < 0) return;

    const gizi = hitungGizi(r.bahan, r.porsi);
    kandidat.push({
      resep: r,
      nilai: nilai,
      mahal: anggaran > 0 && hargaResep(r) > anggaran * 1.2,
      selisih: target ? Math.round(Math.abs(gizi.kalori - target) / target * 4) : 0,
      terpakai: namaBahanResep(r.bahan).filter(function (n) { return punya.includes(n); }).length,
      dipakai: pemakaian[r.nama] || 0,
      acak: Math.random()
    });
  });

  if (!kandidat.length) return null;

  // buang yang kemahalan, kecuali semuanya mahal
  const hemat = kandidat.filter(function (k) { return !k.mahal; });
  const pilihan = hemat.length ? hemat : kandidat;

  // urutan: paling sedikit catatan, paling dekat target kalori, paling banyak pakai bahan yang ada, paling jarang dipakai
  pilihan.sort(function (a, b) {
    return (a.nilai - b.nilai) || (a.selisih - b.selisih) || (b.terpakai - a.terpakai) ||
           (a.dipakai - b.dipakai) || (a.acak - b.acak);
  });
  return pilihan[0].resep;
}

function buatMenuSeminggu() {
  const menu = {};
  const pemakaian = {};

  for (let hari = 0; hari < 7; hari++) {
    menu[hari] = [];
    for (let j = 0; j < 3; j++) {
      const resep = pilihResep(j, pemakaian, '');
      menu[hari].push(resep ? resep.nama : '');
      if (resep) pemakaian[resep.nama] = (pemakaian[resep.nama] || 0) + 1;
    }
  }

  S.menu = menu;
  simpan('menu');
  simpan('prefMenu');
  simpan('tubuh');
}

function susunUlang() {
  buatMenuSeminggu();
  toast('Menu disusun ulang');
  render();
}

function gantiMenu(hari, j) {
  const pemakaian = {};
  Object.values(S.menu).forEach(function (m) {
    m.forEach(function (nama) {
      if (nama) pemakaian[nama] = (pemakaian[nama] || 0) + 1;
    });
  });

  const baru = pilihResep(j, pemakaian, S.menu[hari][j]);
  if (!baru) return toast('Tidak ada pilihan lain yang cocok untukmu');

  S.menu[hari][j] = baru.nama;
  simpan('menu');
  render();
}

function ubahTidakSuka(nama) {
  const posisi = S.prefMenu.tidakSuka.indexOf(nama);
  if (posisi < 0) S.prefMenu.tidakSuka.push(nama);
  else S.prefMenu.tidakSuka.splice(posisi, 1);
  render();
}

// Total bahan seminggu, dikali jumlah orang
function hitungBelanja() {
  const total = {};
  const punya = S.prefMenu.punya || [];

  Object.values(S.menu).forEach(function (menuHari) {
    menuHari.forEach(function (namaResep) {
      const resep = cariResep(namaResep);
      if (!resep) return;
      resep.bahan.forEach(function (b) {
        if (punya.includes(DAFTAR_BAHAN[b.index].nama)) return;   // sudah punya, nggak usah dibeli
        const gram = (b.gram / resep.porsi) * S.prefMenu.orang;
        total[b.index] = (total[b.index] || 0) + gram;
      });
    });
  });

  return Object.keys(total).map(function (i) {
    const nama = DAFTAR_BAHAN[i].nama;
    return { nama: nama, gram: total[i], biaya: (total[i] / 1000) * (HARGA_KG[nama] || 0) };
  });
}

function tulisBerat(gram) {
  if (gram >= 1000) return (Math.round(gram / 100) / 10) + ' kg';
  return Math.round(gram) + ' g';
}

function salinBelanja() {
  const teks = hitungBelanja().map(function (b) {
    return '- ' + b.nama + ': ' + tulisBerat(b.gram);
  }).join('\n');

  navigator.clipboard.writeText(teks).then(function () {
    toast('Daftar belanja disalin');
  });
}

function ubahPunya(nama) {
  if (!S.prefMenu.punya) S.prefMenu.punya = [];
  const posisi = S.prefMenu.punya.indexOf(nama);
  if (posisi < 0) S.prefMenu.punya.push(nama);
  else S.prefMenu.punya.splice(posisi, 1);
  render();
}

function menuLangkah1() {
  let chipTidakSuka = '';
  let chipPunya = '';
  DAFTAR_BAHAN.forEach(function (b) {
    if (b.nama === 'Minyak goreng' || b.nama === 'Gula pasir') return;
    const tidakSuka = S.prefMenu.tidakSuka.includes(b.nama) ? 'on' : '';
    const punya = (S.prefMenu.punya || []).includes(b.nama) ? 'on' : '';
    chipTidakSuka += `<button class="chip ${tidakSuka}" onclick="ubahTidakSuka('${b.nama}')">${b.nama}</button>`;
    chipPunya += `<button class="chip ${punya}" onclick="ubahPunya('${b.nama}')">${b.nama}</button>`;
  });

  const t = S.tubuh;
  const target = targetKalori();
  const infoTarget = target
    ? `<div class="note y">Kebutuhan energimu sekitar ${target} kkal per hari (perkiraan, bukan anjuran medis). Menu disusun mendekati angka ini.</div>`
    : '';
  const catatan = adaMenu()
    ? '<div class="note y">Menu minggu ini sudah ada. Tekan Lanjut untuk melihatnya, atau ubah isian di sini lalu tekan Susun ulang semua di langkah berikutnya.</div>'
    : '';

  return `
    <h2>Menu seminggu untukmu</h2>
    <p class="mut">Isi sekali, NutriMate menyusun menu yang pas dengan kebutuhan dan uang makanmu.</p>

    <label>Untuk berapa orang?</label>
    <input type="number" min="1" max="10" value="${S.prefMenu.orang}" style="max-width:140px;"
           oninput="S.prefMenu.orang = Math.min(10, Math.max(1, Number(this.value) || 1))">

    <label>Umur (tahun)</label>
    <input type="number" min="10" max="100" value="${t.umur}" style="max-width:140px;"
           oninput="S.tubuh.umur = Number(this.value) || ''">
    <label>Berat badan (kg)</label>
    <input type="number" min="20" max="250" value="${t.berat}" style="max-width:140px;"
           oninput="S.tubuh.berat = Number(this.value) || ''">
    <label>Tinggi badan (cm)</label>
    <input type="number" min="100" max="230" value="${t.tinggi}" style="max-width:140px;"
           oninput="S.tubuh.tinggi = Number(this.value) || ''">
    <label>Jenis kelamin</label>
    <select onchange="S.tubuh.jk = this.value">
      <option value="p" ${t.jk === 'p' ? 'selected' : ''}>Perempuan</option>
      <option value="l" ${t.jk === 'l' ? 'selected' : ''}>Laki-laki</option>
    </select>
    <label>Aktivitas sehari-hari</label>
    <select onchange="S.tubuh.aktivitas = this.value">
      <option value="ringan" ${t.aktivitas === 'ringan' ? 'selected' : ''}>Ringan (kuliah, banyak duduk)</option>
      <option value="sedang" ${t.aktivitas === 'sedang' ? 'selected' : ''}>Sedang (sering jalan, olahraga 1-3x seminggu)</option>
      <option value="aktif" ${t.aktivitas === 'aktif' ? 'selected' : ''}>Aktif (olahraga hampir tiap hari)</option>
    </select>
    ${infoTarget}

    <label>Uang makan per hari untuk satu orang (Rp, kosongkan kalau bebas)</label>
    <input type="number" min="0" step="1000" value="${S.prefMenu.anggaran || ''}" style="max-width:200px;"
           oninput="S.prefMenu.anggaran = Number(this.value) || 0">

    <label>Bahan yang sudah ada di rumah (dipakai duluan, tidak masuk daftar belanja)</label>
    <div class="chips">${chipPunya}</div>

    <label>Bahan yang tidak kamu suka (opsional)</label>
    <div class="chips">${chipTidakSuka}</div>
    ${catatan}`;
}

function menuLangkah2() {
  if (!adaMenu()) {
    return `
      <h2>Belum ada menu yang cocok</h2>
      <p class="mut">Belum ada resep yang cocok dengan pantangan dan kondisimu. Coba kurangi bahan yang tidak disukai, atau buat resep sendiri di tab Resep.</p>`;
  }

  let kartu = '';
  const target = targetKalori();
  HARI.forEach(function (namaHari, hari) {
    const menuHari = S.menu[hari] || ['', '', ''];
    let baris = '';
    let kalori = 0;
    let gula = 0;
    let biaya = 0;

    WAKTU_MAKAN.forEach(function (waktu, j) {
      const resep = cariResep(menuHari[j]);
      if (resep) {
        const gizi = hitungGizi(resep.bahan, resep.porsi);
        kalori += gizi.kalori;
        gula += gizi.gula;
        biaya += hargaResep(resep);
      }
      baris += `
        <div class="menu-baris">
          <small>${waktu}</small>
          <span>${resep ? esc(resep.nama) : 'Belum ada yang cocok'}</span>
          <button class="ganti" onclick="gantiMenu(${hari}, ${j})">Ganti</button>
        </div>`;
    });

    kartu += `
      <div class="menu-hari">
        <h3>${namaHari}</h3>
        ${baris}
        <p class="kalori">${Math.round(kalori)} kkal${target ? ' (target ' + target + ')' : ''}, gula ${Math.round(gula)} g, Rp${Math.round(biaya).toLocaleString('id-ID')} per orang</p>
      </div>`;
  });

  return `
    <h2>Menu seminggumu</h2>
    <p class="mut">Disusun dari resep yang aman untuk pantangan dan kondisimu. Tidak cocok dengan satu menu? Tekan Ganti.</p>
    <button class="ghost kecil" style="margin:0 0 14px;" onclick="susunUlang()">Susun ulang semua</button>
    <div class="menu-grid">${kartu}</div>`;
}

function menuLangkah3() {
  const daftar = hitungBelanja();

  if (!daftar.length) {
    return `
      <h2>Daftar belanja</h2>
      <p class="mut">Belum ada yang perlu dibeli. Belum ada menu, atau semua bahannya sudah kamu punya.</p>`;
  }

  let isi = '';
  let totalBiaya = 0;
  daftar.forEach(function (b) {
    totalBiaya += b.biaya;
    isi += `<div class="row">${b.nama}<b>${tulisBerat(b.gram)} (Rp${Math.round(b.biaya).toLocaleString('id-ID')})</b></div>`;
  });

  return `
    <h2>Daftar belanja seminggu</h2>
    <p class="mut">Untuk ${S.prefMenu.orang} orang. Harganya perkiraan, sesuaikan dengan harga di pasar tempatmu.</p>
    ${isi}
    <div class="row">Perkiraan total<b>Rp${Math.round(totalBiaya).toLocaleString('id-ID')}</b></div>
    <button class="ghost kecil" onclick="salinBelanja()">Salin daftar</button>`;
}

function selesaiMenu() {
  S.langkah.menu = 0;
  toast('Menu mingguan tersimpan');
  render();
}

// ===== 11. Fitur: Profil Pantangan =====
function profilLangkah1() {
  let chipKondisi = '';
  Object.keys(KONDISI).forEach(function (nama) {
    const aktif = S.kondisi.includes(nama) ? 'on' : '';
    chipKondisi += `<button class="chip ${aktif}" onclick="ubahKondisi('${nama}')">${nama}</button>`;
  });

  return `
    <h2>Alergi, pola makan, dan kondisi khusus</h2>
    <p class="mut">Boleh pilih lebih dari satu. Semuanya opsional.</p>

    ${kelompokPantangan()}

    <label>Kondisi kesehatan khusus</label>
    <p class="mut" style="margin-bottom:8px;">Penyakit yang butuh pengaturan makan.</p>
    <div class="chips">${chipKondisi}</div>

    <p class="mut" style="margin-top:14px;">Data kesehatanmu disimpan di akunmu dan hanya dipakai untuk menyesuaikan hasil.</p>`;
}

function profilLangkah2() {
  if (!S.profil.length && !S.kondisi.length) {
    return `
      <h2>Ringkasan</h2>
      <p class="mut">Belum ada yang dipilih. Tidak apa-apa, bisa diisi nanti.</p>`;
  }

  let pantangan = '';
  if (S.profil.length) {
    pantangan = '<label>Pantangan</label><div class="chips">';
    S.profil.forEach(function (p) {
      pantangan += `<span class="chip on">${p}</span>`;
    });
    pantangan += '</div>';
  }

  let kondisi = '';
  if (S.kondisi.length) {
    kondisi = '<label>Kondisi khusus dan yang perlu dihindari</label>';
    S.kondisi.forEach(function (nama) {
      kondisi += `
        <div class="note y">
          <b>${nama}</b><br>${KONDISI[nama].saran}
        </div>`;
    });
  }

  return `
    <h2>Ringkasan</h2>
    <p class="mut">Ini dipakai untuk mengecek label, produk, dan resep.</p>
    ${pantangan}
    ${kondisi}
    ${catatanMedis()}`;
}

function ubahKondisi(nama) {
  const posisi = S.kondisi.indexOf(nama);
  if (posisi < 0) S.kondisi.push(nama);
  else S.kondisi.splice(posisi, 1);
  render();
}

function ubahPantangan(nama) {
  const posisi = S.profil.indexOf(nama);
  if (posisi < 0) S.profil.push(nama);
  else S.profil.splice(posisi, 1);
  render();
}

function simpanProfil() {
  simpan('profil');
  simpan('kondisi');
  S.langkah.profil = 0;
  toast('Profil tersimpan');
  render();
}

// ===== 12. Tampilan utama dan navigasi =====
const TAMPILAN = {
  label:   [labelLangkah1, labelLangkah2, labelLangkah3],
  banding: [bandingLangkah1, bandingLangkah2, bandingLangkah3],
  resep:   [resepCari, resepLangkah1, resepLangkah2, resepLangkah3],
  menu:    [menuLangkah1, menuLangkah2, menuLangkah3],
  profil:  [profilLangkah1, profilLangkah2]
};

function tampilkanAuth() {
  const masuk = (S.modeAuth === 'masuk');

  $('#app').innerHTML = `
    <div class="auth card">
      <div class="merek">
        <img src="logo.svg" alt="" width="64" height="64">
        <h1>NutriMate</h1>
        <p>Pilih makanan yang cocok untukmu</p>
      </div>
      <p class="mut">${masuk ? 'Masuk dulu ya, supaya datamu tersimpan.' : 'Buat akun baru, gratis kok.'}</p>
      <label>Email</label>
      <input id="email" type="email">
      <label>Kata sandi</label>
      <input id="sandi" type="password" placeholder="Minimal 6 karakter"
             onkeydown="if (event.key === 'Enter') submitAuth()">
      <button class="btn full" onclick="submitAuth()">${masuk ? 'Masuk' : 'Daftar'}</button>
      <p class="ganti-mode" onclick="gantiModeAuth()">
        ${masuk ? 'Belum punya akun? Daftar' : 'Sudah punya akun? Masuk'}
      </p>
    </div>`;
}

// Petunjuk singkat di panel kanan untuk tiap fitur
const BANTUAN = {
  label: 'Cari tabel "Informasi Nilai Gizi" di belakang kemasan. Isi angka per sajian sesuai satuannya.',
  banding: 'Isi angka per 100 g supaya adil. Kalau angka di kemasan per sajian, cari lewat nama merek saja.',
  resep: 'Masukkan semua bahan beserta beratnya. Hasil gizi dibagi sesuai jumlah porsi.',
  menu: 'Menu disusun otomatis dari resep yang aman untukmu. Tidak cocok dengan satu menu? Tekan Ganti.',
  profil: 'Pantangan yang disimpan dipakai untuk mengecek label, produk, dan resep.'
};

// Animasi geser hanya dimainkan saat pindah tab atau langkah
let animasiBerikutnya = false;

function tampilkanOnboarding() {
  $('#app').innerHTML = `
    <div class="auth lebar card">
      <h1 class="logo"><i></i>Selamat datang!</h1>
      <p class="mut" style="margin-top:8px;">
        Sebelum mulai, pilih alergi dan pola makananmu. NutriMate akan memberi peringatan
        kalau ada produk atau resep yang tidak cocok. Kalau tidak ada, boleh dilewati.
      </p>
      ${kelompokPantangan()}
      <button class="btn full" onclick="selesaiOnboarding(true)">Simpan dan mulai</button>
      <p class="ganti-mode" onclick="selesaiOnboarding(false)">Lewati dulu</p>
    </div>`;
}

function selesaiOnboarding(simpanPilihan) {
  if (simpanPilihan) {
    simpan('profil');
  } else {
    S.profil = [];
  }
  S.pengaturan.siap = true;
  simpan('pengaturan');
  render();
}

// Layar kalau data gagal dimuat, supaya tidak dikira pengguna baru
function tampilkanGagalMuat() {
  let petunjuk = '';
  if (S.gagalMuat.includes('permission denied')) {
    petunjuk = '<p class="mut">Izin tabel di Supabase belum diberikan. Jalankan perintah grant di SQL Editor, lalu coba lagi.</p>';
  }

  $('#app').innerHTML = `
    <div class="auth card">
      <h2>Datamu belum bisa dimuat</h2>
      <p class="mut">${esc(S.gagalMuat)}</p>
      ${petunjuk}
      <button class="btn full" onclick="muatData()">Coba lagi</button>
      <p class="ganti-mode" onclick="keluar()">Keluar</p>
    </div>`;
}

function render() {
  // Belum login: hanya halaman masuk
  if (!S.user) {
    tampilkanAuth();
    return;
  }

  // Data gagal dimuat: jangan tampilkan sambutan, beri jalan keluar
  if (S.gagalMuat) {
    tampilkanGagalMuat();
    return;
  }

  // Login pertama kali: arahkan isi pantangan dulu
  if (!S.pengaturan.siap) {
    tampilkanOnboarding();
    return;
  }

  const tab = TAB[S.tab];
  const langkah = S.langkah[S.tab];
  const terakhir = (langkah === tab.langkah.length - 1);
  const aksi = AKSI_AKHIR[S.tab];
  const persen = Math.round(((langkah + 1) / tab.langkah.length) * 100);
  const animasi = animasiBerikutnya ? 'animasi' : '';
  animasiBerikutnya = false;

  let menuTab = '';
  Object.keys(TAB).forEach(function (kunci) {
    const aktif = (kunci === S.tab) ? 'on' : '';
    menuTab += `<button class="tab ${aktif}" onclick="pindahTab('${kunci}')">${TAB[kunci].judul}</button>`;
  });

  let penanda = '';
  tab.langkah.forEach(function (nama, i) {
    let kelas = '';
    if (i === langkah) kelas = 'on';
    else if (i < langkah) kelas = 'done';
    penanda += `<span class="dot ${kelas}">${nama}</span>`;
  });

  const tombolKembali = langkah > 0
    ? '<button class="ghost" onclick="kembali()">Kembali</button>'
    : '<span></span>';
  const tombolLanjut = terakhir
    ? `<button class="btn" onclick="${aksi[1]}">${aksi[0]}</button>`
    : '<button class="btn" onclick="lanjut()">Lanjut</button>';


  $('#app').innerHTML = `
    <div class="app-grid">
      <aside class="side">
        <span class="logo"><img src="logo.svg" alt="" width="30" height="30">NutriMate</span>
        <nav>${menuTab}</nav>
        <div class="akun">
          <small>${esc(S.user.email)}</small>
          <button class="ghost" onclick="keluar()">Keluar</button>
        </div>
      </aside>

      <main class="card">
        <div class="dots">${penanda}</div>
        <div class="progres"><div style="width:${persen}%"></div></div>
        <section class="slide ${animasi}">${TAMPILAN[S.tab][langkah]()}</section>
        <div class="foot">${tombolKembali}${tombolLanjut}</div>
      </main>

      <aside class="info">
        <div class="panel">
          <h3>Petunjuk</h3>
          <p>${BANTUAN[S.tab]}</p>
        </div>
        ${panelProfil()}
        ${panelRiwayat()}
        ${panelTambahan()}
      </aside>
    </div>`;
}

function pindahTab(nama) {
  S.tab = nama;
  animasiBerikutnya = true;
  render();
  window.scrollTo(0, 0);
}

function kembali() {
  S.langkah[S.tab]--;
  animasiBerikutnya = true;
  render();
  window.scrollTo(0, 0);
}

function lanjut() {
  const langkah = S.langkah[S.tab];
  const l = S.label;

  // Pengecekan sebelum pindah ke langkah berikutnya
  if (S.tab === 'menu' && langkah === 0 && !adaMenu()) {
    buatMenuSeminggu();
    toast('Menu seminggu sudah disusun');
  }
  if (S.tab === 'label' && langkah === 0 && !l.gula && !l.natrium && !l.serat && !l.jenuh) {
    return toast('Isi minimal satu nilai gizi dulu ya');
  }
  if (S.tab === 'resep' && langkah === 0 && !S.draf.nama.trim()) {
    return toast('Isi nama resep dulu ya');
  }
  if (S.tab === 'resep' && langkah === 1 && !S.draf.bahan.length) {
    return toast('Tambah minimal satu bahan');
  }
  if (S.tab === 'banding' && langkah < 2) {
    const k = (langkah === 0) ? 'a' : 'b';
    if (!punyaData(S.banding[k])) return toast('Foto labelnya atau cari produknya dulu ya');
  }

  S.langkah[S.tab]++;
  animasiBerikutnya = true;
  render();
  window.scrollTo(0, 0);
}

// ===== 13. Jalankan saat halaman dibuka =====
const waktuBuka = Date.now();

// Layar logo ditutup setelah data siap, dan tampil minimal 0,8 detik
function tutupSplash() {
  const splash = $('#splash');
  if (!splash) return;

  const sisa = Math.max(0, 800 - (Date.now() - waktuBuka));
  setTimeout(function () {
    splash.classList.add('hilang');
    setTimeout(function () { splash.remove(); }, 400);
  }, sisa);
}

async function mulai() {
  try {
    const hasil = await db.auth.getSession();
    if (hasil.data.session) {
      S.user = hasil.data.session.user;
      await muatData();
    } else {
      render();
    }
  } finally {
    tutupSplash();
  }
}

mulai();