/*
  NutriMate
  Tab: Hari ini, Cek produk, Menu, Resep, Profil.
  Kunci Supabase ada di config.js, data tetap ada di data.js.
*/

// ===== 1. Koneksi ke Supabase =====
// Sesi login disimpan di sessionStorage, jadi hilang saat tab atau browser ditutup
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { storage: window.sessionStorage }
});

// ===== 2. Daftar tab =====
const TAB = {
  harian: { judul: 'Hari ini',   langkah: ['Hari ini', 'Riwayat'] },
  produk: { judul: 'Cek produk', langkah: ['Produk pertama', 'Bandingkan (opsional)', 'Hasil'] },
  menu:   { judul: 'Menu',       langkah: ['Preferensi', 'Menu seminggu', 'Belanja'] },
  resep:  { judul: 'Resep',      langkah: ['Nama resep', 'Bahan', 'Hasil gizi'] },
  profil: { judul: 'Profil',     langkah: ['Pantangan', 'Data diri', 'Ringkasan'] }
};

// Tombol di langkah terakhir tiap tab: [teks tombol, fungsi yang dipanggil]
const AKSI_AKHIR = {
  harian: ['Kembali ke hari ini', 'kembaliHariIni()'],
  produk: ['Cek produk lain', 'resetProduk()'],
  menu:   ['Selesai', 'selesaiMenu()'],
  resep:  ['Simpan resep', 'simpanResep()'],
  profil: ['Simpan profil', 'simpanProfil()']
};

// Petunjuk singkat di panel kanan
const BANTUAN = {
  harian: 'Tekan Sudah makan di menu rencanamu, atau catat makanan lain. Totalnya dibandingkan dengan patokan harian.',
  produk: 'Foto tabel gizi dan komposisi. Kalau ukuran sajian terbaca, dua produk dibandingkan per 100 g supaya adil.',
  menu: 'Menu disusun otomatis dari resep yang aman untukmu. Tidak cocok dengan satu menu? Tekan Ganti.',
  resep: 'Resep yang kamu simpan ikut jadi pilihan di menu dan di catatan harian.',
  profil: 'Pantangan dan data dirimu dipakai di semua fitur.'
};

// ===== 3. State aplikasi =====
function produkKosong() {
  return { nama: '', sajian: '', kalori: '', gula: '', natrium: '', serat: '', jenuh: '', bahan: '' };
}

function produkBaru() {
  return {
    a: produkKosong(),
    b: produkKosong(),
    kata: { a: '', b: '' },
    status: { a: '', b: '' },
    hasilCari: { a: [], b: [] }
  };
}

const S = {
  user: null,
  halaman: 'beranda',          // sebelum login: beranda atau auth
  modeAuth: 'masuk',
  tab: 'harian',
  langkah: { harian: 0, produk: 0, menu: 0, resep: 0, profil: 0 },
  gagalMuat: '',

  // data yang disimpan ke Supabase (nama key = kolom "kind")
  profil: [],
  kondisi: [],
  tubuh: { usia: '', jk: '', tinggi: '', berat: '', aktif: '' },
  pengaturan: { siap: false },
  prefMenu: { orang: 1, tidakSuka: [] },
  resep: [],
  menu: {},
  catatan: {},
  belanjaCek: {},

  // data sementara (tidak disimpan)
  pilih: null,
  draf: { nama: '', porsi: 1, bahan: [] },
  produk: produkBaru()
};

// ===== 4. Fungsi bantu =====
const $ = (selector) => document.querySelector(selector);
const angka = (nilai) => Number(nilai) || 0;

function bulat1(x) {
  if (x === null || x === undefined || x === '' || isNaN(x)) return '';
  return Math.round(x * 10) / 10;
}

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

function kartuStat(nama, nilai) {
  return `<div class="stat">${nama}<b>${nilai}</b></div>`;
}

// Tanggal dalam bentuk 2026-12-22, dipakai sebagai kunci catatan
function kunciTanggal(tanggal) {
  const d = tanggal || new Date();
  const bulan = String(d.getMonth() + 1).padStart(2, '0');
  const hari = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + bulan + '-' + hari;
}

// 0 = Senin sampai 6 = Minggu
function indeksHariIni() {
  return (new Date().getDay() + 6) % 7;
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

// ===== 6. Masuk, daftar, keluar =====
function keAuth(mode) {
  S.halaman = 'auth';
  S.modeAuth = mode;
  render();
}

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
  Object.assign(S, {
    user: null,
    halaman: 'beranda',
    tab: 'harian',
    gagalMuat: '',
    profil: [],
    kondisi: [],
    tubuh: { usia: '', jk: '', tinggi: '', berat: '', aktif: '' },
    pengaturan: { siap: false },
    prefMenu: { orang: 1, tidakSuka: [] },
    resep: [],
    menu: {},
    catatan: {},
    belanjaCek: {},
    pilih: null,
    produk: produkBaru()
  });
  render();
}

// ===== 7. Satuan gizi dan pengecekan angka =====
// Satuan pertama adalah satuan dasar yang dipakai untuk menghitung
const SATUAN_GIZI = {
  gula: ['g', 'mg'],
  natrium: ['mg', 'g'],
  serat: ['g', 'mg'],
  jenuh: ['g', 'mg']
};

const NAMA_KOLOM = { gula: 'gula', natrium: 'natrium', serat: 'serat', jenuh: 'lemak jenuh', kalori: 'kalori' };

// Batas wajar per 100 g. Di atas ini hampir pasti salah baca atau salah ketik.
const BATAS_WAJAR = { gula: 100, natrium: 40000, serat: 100, jenuh: 100, kalori: 900 };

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
    opsi += `<option value="${s}" ${s === m.satuan ? 'selected' : ''}>${s}</option>`;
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

// Isian angka biasa tanpa pilihan satuan
function isianBiasa(jalur, kolom, judul, nilai) {
  return `
    <div>
      <label>${judul}</label>
      <input type="number" min="0" step="any" value="${nilai}" oninput="${jalur}.${kolom} = this.value">
    </div>`;
}

// Nilai per 100 g kalau ukuran sajian diketahui, kalau tidak dipakai apa adanya
function per100(p, kolom) {
  const sajian = angka(p.sajian);
  const nilai = angka(p[kolom]);
  return sajian > 0 ? (nilai * 100) / sajian : nilai;
}

// Daftar kolom yang angkanya tidak masuk akal
function periksaAngka(p) {
  const masalah = [];
  ['gula', 'natrium', 'serat', 'jenuh', 'kalori'].forEach(function (k) {
    if (p[k] === '' || p[k] === undefined) return;
    if (angka(p[k]) < 0 || per100(p, k) > BATAS_WAJAR[k]) masalah.push(NAMA_KOLOM[k]);
  });
  return masalah;
}

// Apakah produk sudah punya data (dari foto, pencarian, atau isian manual)
function punyaData(p) {
  const adaAngka = ['kalori', 'gula', 'natrium', 'serat', 'jenuh'].some(function (k) {
    return p[k] !== '' && p[k] !== undefined;
  });
  return adaAngka || (p.bahan || '').trim() !== '';
}

// ===== 8. Pantangan dan kondisi khusus =====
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

  // vegetarian tidak makan ikan juga
  if (tag.includes('seafood') && !tag.includes('daging')) tag.push('daging');
  if (gula >= batasGula) tag.push('gula');
  return tag;
}

// Pantangan pengguna yang bentrok dengan tag tertentu
function cekPantangan(tag) {
  return S.profil.filter(function (p) {
    return tag.includes(PANTANGAN[p]);
  });
}

const NAMA_ZAT = { gula: 'gulanya', natrium: 'natriumnya', jenuh: 'lemak jenuhnya' };
const SATUAN_ZAT = { gula: 'g', natrium: 'mg', jenuh: 'g' };

function namaBahanResep(daftar) {
  return daftar.map(function (b) {
    return DAFTAR_BAHAN[b.index].nama;
  });
}

/*
  Mengecek satu produk, resep, atau makanan terhadap kondisi pengguna.
  Data yang dikirim:
    teks  : daftar bahan atau nama makanan
    nilai : { gula, natrium, jenuh }
    bahan : daftar nama bahan (dari fitur Resep)
    tag   : tag makanan jadi
    jenis : 'makanan' kalau makanan jadi (memakai batas sendiri)
  Hasilnya daftar temuan: { kondisi, tingkat, alasan }
*/
function cekKondisi(data) {
  const temuan = [];
  const nilai = data.nilai || {};
  const daftarBahan = data.bahan || [];
  const tagMakanan = data.tag || [];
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
    const batasZat = (data.jenis === 'makanan') ? k.batasMakanan : k.batas;
    for (const zat in batasZat) {
      const angkaZat = angka(nilai[zat]);
      const batasi = batasZat[zat][0];
      const hindari = batasZat[zat][1];
      const tulis = NAMA_ZAT[zat] + ' ' + bulat1(angkaZat) + ' ' + SATUAN_ZAT[zat];

      if (angkaZat >= hindari) tambah(nama, 'hindari', tulis + ', tergolong tinggi');
      else if (angkaZat >= batasi) tambah(nama, 'batasi', tulis + ', cukup tinggi');
    }

    // 2. Ada kata yang perlu dihindari
    k.kata.forEach(function (kata) {
      if (teks.includes(kata)) tambah(nama, 'hindari', 'mengandung ' + kata);
    });

    // 3. Ada bahan resep yang kurang cocok
    daftarBahan.forEach(function (bahan) {
      if (k.bahan.includes(bahan)) tambah(nama, k.tingkatBahan, 'ada bahan ' + bahan.toLowerCase());
    });

    // 4. Makanan jadi dengan tag yang perlu dihindari
    tagMakanan.forEach(function (t) {
      if (k.tagHindari.includes(t)) tambah(nama, 'hindari', 'makanan ' + (NAMA_TAG[t] || t));
    });
  });

  return temuan;
}

// Nama kondisi yang sebaiknya dihindari (untuk menentukan produk yang lebih baik)
function kondisiBentrok(produk) {
  const daftar = [];
  cekKondisi({ teks: produk.bahan, nilai: produk }).forEach(function (t) {
    if (t.tingkat === 'hindari' && !daftar.includes(t.kondisi)) daftar.push(t.kondisi);
  });
  return daftar;
}

function catatanTemuan(temuan) {
  let isi = '';
  temuan.forEach(function (t) {
    const merah = (t.tingkat === 'hindari');
    isi += `
      <div class="note ${merah ? 'r' : 'y'}">
        ${esc(t.kondisi)}: ${merah ? 'sebaiknya dihindari' : 'batasi'}, ${esc(t.alasan)}.
      </div>`;
  });
  return isi;
}

// Hasil pengecekan kondisi untuk resep dan makanan (datanya lengkap)
function kotakKondisi(temuan, judul) {
  if (!S.kondisi.length) return '';
  const awal = judul ? `<label>${esc(judul)}</label>` : '';

  if (!temuan.length) {
    return awal + '<div class="note g">Tidak ada yang bentrok dengan kondisi khususmu.</div>';
  }
  return awal + catatanTemuan(temuan);
}

function catatanMedis() {
  if (!S.kondisi.length) return '';
  return '<p class="mut" style="margin-top:12px;">Hasil ini perkiraan, bukan saran medis. Tanyakan ke dokter atau ahli gizi untuk anjuran yang pas untukmu.</p>';
}

// Catatan kalau ada nama lain gula di daftar bahan
function infoGulaLain(teks) {
  const kecil = (teks || '').toLowerCase();
  const ketemu = NAMA_LAIN_GULA.filter(function (nama) {
    return kecil.includes(nama);
  });
  if (!ketemu.length) return '';

  return `<div class="note y">Ada gula dengan nama lain di bahan (${ketemu.join(', ')}). Gula dari susu atau buah alami, sedangkan sukrosa dan sirup biasanya tambahan.</div>`;
}

/*
  Penilaian produk kemasan dengan tiga kemungkinan:
  cocok, tidak cocok, atau belum bisa dipastikan (data bahan kosong atau angka janggal).
*/
function penilaianProfil(p, judul) {
  const awal = judul ? `<label>${esc(judul)}</label>` : '';

  if (!S.profil.length && !S.kondisi.length) {
    return awal + '<div class="note y">Kamu belum memilih pantangan atau kondisi di Profil, jadi produk ini belum dicek.</div>';
  }

  const bahanKosong = (p.bahan || '').trim().length < 5;
  const janggal = periksaAngka(p);
  const bentrok = cekPantangan(tagDariTeks(p.bahan, angka(p.gula), 10));
  const temuan = cekKondisi({ teks: p.bahan, nilai: p });
  const hindari = temuan.filter(function (t) { return t.tingkat === 'hindari'; });

  let isi = awal;
  if (bentrok.length) {
    isi += `<div class="note r">Tidak cocok dengan pantanganmu: ${bentrok.join(', ')}</div>`;
  }
  isi += catatanTemuan(temuan);

  if (janggal.length) {
    isi += `<div class="note y">Angka ${janggal.join(', ')} terlihat tidak wajar. Cek lagi di Perbaiki hasil bacaan.</div>`;
  }
  if (bahanKosong) {
    isi += '<div class="note y">Daftar bahan belum ada, jadi pantangan dan kondisimu belum bisa dipastikan. Foto bagian komposisi atau isi manual.</div>';
  }
  if (!bentrok.length && !hindari.length && !bahanKosong && !janggal.length) {
    isi += '<div class="note g">Tidak ada yang bentrok dengan profilmu berdasarkan data yang terbaca.</div>';
  }

  return isi + infoGulaLain(p.bahan);
}

// ===== 9. Resep dan gizi =====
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

function semuaResep() {
  return RESEP_BAWAAN.concat(S.resep);
}

function cariResep(nama) {
  return semuaResep().find(function (r) { return r.nama === nama; });
}

// Resep diubah jadi bentuk yang sama dengan makanan umum
function resepKePilihan(r) {
  const gizi = hitungGizi(r.bahan, r.porsi);
  let tag = [];
  r.bahan.forEach(function (b) {
    tag = tag.concat(DAFTAR_BAHAN[b.index].tag);
  });

  return {
    nama: r.nama,
    takaran: '1 porsi',
    kalori: gizi.kalori,
    protein: gizi.protein,
    karbo: gizi.karbo,
    lemak: gizi.lemak,
    gula: gizi.gula,
    natrium: 0,
    jenuh: 0,
    tag: tag,
    bahan: namaBahanResep(r.bahan)
  };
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
    <p class="mut">Resep buatanmu ikut muncul di menu mingguan dan di catatan harian.</p>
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

// ===== 10. Target dan patokan harian =====
// Perkiraan kebutuhan kalori (rumus Mifflin-St Jeor, hanya untuk dewasa)
function kebutuhanKalori() {
  const t = S.tubuh;
  const usia = angka(t.usia);
  const tinggi = angka(t.tinggi);
  const berat = angka(t.berat);

  if (usia < 18 || usia > 100 || !tinggi || !berat || !t.jk || !t.aktif) return null;

  const bmr = 10 * berat + 6.25 * tinggi - 5 * usia + (t.jk === 'L' ? 5 : -161);
  const faktor = { jarang: 1.2, sedang: 1.375, aktif: 1.55 }[t.aktif];
  return Math.round(bmr * faktor);
}

// Patokan umum, bukan anjuran medis. Cek ulang sumbernya sebelum dicantumkan di laporan.
function targetHarian() {
  const gulaKetat = S.kondisi.includes('Diabetes') || S.profil.includes('Rendah gula');
  const natriumKetat = S.kondisi.includes('Hipertensi') || S.kondisi.includes('Gagal ginjal');

  return {
    kalori: kebutuhanKalori(),
    gula: gulaKetat ? 25 : 50,
    natrium: natriumKetat ? 1500 : 2000
  };
}

// ===== 11. Fitur: Hari ini (catatan makan) =====
function totalHari(kunci) {
  const total = { kalori: 0, protein: 0, karbo: 0, lemak: 0, gula: 0, natrium: 0, jenuh: 0 };
  (S.catatan[kunci] || []).forEach(function (m) {
    for (const zat in total) total[zat] += angka(m[zat]);
  });
  return total;
}

function simpanCatatan() {
  // simpan 60 hari terakhir saja
  const batas = new Date();
  batas.setDate(batas.getDate() - 60);
  const kunciBatas = kunciTanggal(batas);
  Object.keys(S.catatan).forEach(function (k) {
    if (k < kunciBatas) delete S.catatan[k];
  });
  simpan('catatan');
}

// Menambah satu makanan ke catatan hari ini
function simpanEntri(m, waktu, porsi) {
  const kunci = kunciTanggal();
  if (!S.catatan[kunci]) S.catatan[kunci] = [];

  S.catatan[kunci].push({
    w: waktu,
    nama: m.nama + (porsi !== 1 ? ' (x' + porsi + ')' : ''),
    kalori: angka(m.kalori) * porsi,
    protein: angka(m.protein) * porsi,
    karbo: angka(m.karbo) * porsi,
    lemak: angka(m.lemak) * porsi,
    gula: angka(m.gula) * porsi,
    natrium: angka(m.natrium) * porsi,
    jenuh: angka(m.jenuh) * porsi,
    tag: m.tag || []
  });
  simpanCatatan();
}

// Pilihan makanan: resep bawaan, resep buatan sendiri, dan makanan umum
function produkKePilihan(p) {
  return {
    nama: p.nama,
    takaran: '1 sajian (' + p.sajian + ' g)',
    kalori: p.kalori,
    protein: 0,
    karbo: 0,
    lemak: 0,
    gula: p.gula,
    natrium: p.natrium,
    jenuh: p.jenuh,
    tag: tagDariTeks(p.bahan, p.gula / p.sajian * 100, 10),
    bahan: p.bahan.split(',').map(function (b) { return b.trim(); })
  };
}

function semuaPilihan() {
  return semuaResep().map(resepKePilihan)
    .concat(MAKANAN_UMUM)
    .concat(PRODUK_LOKAL.map(produkKePilihan));
}

function cekPilihan(m) {
  const tag = m.tag.slice();
  if (m.gula >= 10) tag.push('gula');

  return {
    pantangan: cekPantangan(tag),
    kondisi: cekKondisi({
      jenis: 'makanan',
      tag: m.tag,
      bahan: m.bahan || [],
      teks: m.nama,
      nilai: { gula: m.gula, natrium: m.natrium, jenuh: m.jenuh }
    })
  };
}

// Makanan yang paling sering dicatat dalam 14 hari terakhir
function makananSering() {
  const hitung = {};
  for (let i = 0; i < 14; i++) {
    const tanggal = new Date();
    tanggal.setDate(tanggal.getDate() - i);
    (S.catatan[kunciTanggal(tanggal)] || []).forEach(function (m) {
      if (!hitung[m.nama]) hitung[m.nama] = { jumlah: 0, entri: m };
      hitung[m.nama].jumlah++;
    });
  }
  return Object.values(hitung)
    .sort(function (a, b) { return b.jumlah - a.jumlah; })
    .slice(0, 6)
    .map(function (x) { return x.entri; });
}

function bukaPilih(w) {
  S.pilih = { w: w, cari: '', porsi: 1 };
  render();
}

function tambahCatatan(indeks) {
  const m = semuaPilihan()[indeks];
  if (!m) return;
  simpanEntri(m, S.pilih.w, S.pilih.porsi);
  toast('Tercatat: ' + m.nama);
  S.pilih = null;
  render();
}

// "Makan lagi": menyalin entri yang pernah dicatat ke waktu makan yang sedang dibuka
function catatUlang(i) {
  const m = makananSering()[i];
  if (!m) return;
  const kunci = kunciTanggal();
  if (!S.catatan[kunci]) S.catatan[kunci] = [];
  S.catatan[kunci].push(Object.assign({}, m, { w: S.pilih.w }));
  simpanCatatan();
  toast('Tercatat: ' + m.nama);
  S.pilih = null;
  render();
}

function sudahMakan(j) {
  const resep = cariResep((S.menu[indeksHariIni()] || [])[j]);
  if (!resep) return;
  simpanEntri(resepKePilihan(resep), j, 1);
  toast('Tercatat: ' + resep.nama);
  render();
}

function hapusCatatan(i) {
  const kunci = kunciTanggal();
  if (!S.catatan[kunci]) return;
  S.catatan[kunci].splice(i, 1);
  simpanCatatan();
  render();
}

function kembaliHariIni() {
  S.langkah.harian = 0;
  render();
}

// Daftar makanan di jendela pencatatan (dipanggil ulang saat mengetik)
function isiDaftarPilih() {
  const kata = S.pilih.cari.toLowerCase();
  let daftar = '';

  semuaPilihan().forEach(function (m, i) {
    if (kata && !m.nama.toLowerCase().includes(kata)) return;

    const cek = cekPilihan(m);
    let lencana = '';
    if (cek.pantangan.length || cek.kondisi.some(function (t) { return t.tingkat === 'hindari'; })) {
      lencana = ' <b class="bad">Tidak cocok</b>';
    } else if (cek.kondisi.length) {
      lencana = ' <b class="mid">Batasi</b>';
    }

    daftar += `
      <div class="row">
        <span>${esc(m.nama)}<br><small class="mut">${esc(m.takaran)}, ${Math.round(m.kalori)} kkal${lencana}</small></span>
        <button class="pilih" onclick="tambahCatatan(${i})">Tambah</button>
      </div>`;
  });

  return daftar || '<p class="mut">Tidak ada yang cocok dengan pencarianmu.</p>';
}

function tampilPilih() {
  let opsiPorsi = '';
  [0.5, 1, 1.5, 2, 3].forEach(function (p) {
    opsiPorsi += `<option value="${p}" ${p === S.pilih.porsi ? 'selected' : ''}>${p}</option>`;
  });

  let sering = '';
  makananSering().forEach(function (m, i) {
    sering += `<button class="chip" onclick="catatUlang(${i})">${esc(m.nama)}</button>`;
  });
  if (sering) {
    sering = `<label>Makan lagi</label><div class="chips">${sering}</div>`;
  }

  return `
    <h2>Catat ${WAKTU_CATAT[S.pilih.w].toLowerCase()}</h2>
    <p class="mut">Nilai gizi makanan adalah perkiraan.</p>
    ${sering}
    <div class="grid">
      <div>
        <label>Cari makanan</label>
        <input placeholder="Contoh: nasi goreng" value="${esc(S.pilih.cari)}"
               oninput="S.pilih.cari = this.value; $('#daftar-pilih').innerHTML = isiDaftarPilih();">
      </div>
      <div>
        <label>Jumlah porsi</label>
        <select onchange="S.pilih.porsi = Number(this.value)">${opsiPorsi}</select>
      </div>
    </div>
    <div id="daftar-pilih" class="daftar-pilih">${isiDaftarPilih()}</div>
    <button class="ghost kecil" onclick="S.pilih = null; render();">Batal</button>`;
}

function batangZat(nama, nilai, batas, satuan) {
  if (!batas) {
    return `
      <div class="zat">
        <div class="zat-atas"><span>${nama}</span><b>${Math.round(nilai)} ${satuan}</b></div>
        <small class="mut">Isi data diri di Profil untuk melihat target.</small>
      </div>`;
  }

  const persen = Math.round((nilai / batas) * 100);
  let kelas = 'good';
  if (persen > 100) kelas = 'bad';
  else if (persen > 80) kelas = 'mid';

  return `
    <div class="zat">
      <div class="zat-atas"><span>${nama}</span><b class="${kelas}">${Math.round(nilai)} / ${Math.round(batas)} ${satuan}</b></div>
      <div class="batang"><div class="isi-${kelas}" style="width:${Math.min(100, persen)}%"></div></div>
    </div>`;
}

// Saran untuk makan berikutnya, bahasanya tidak menghakimi
function saranBerikutnya(total, target) {
  if (total.natrium > target.natrium) {
    return 'Natrium hari ini sudah melewati patokan. Untuk makan berikutnya, pilih yang rendah garam dan perbanyak air putih.';
  }
  if (total.gula > target.gula) {
    return 'Gula hari ini sudah melewati patokan. Untuk makan berikutnya, pilih yang tidak manis, misalnya buah utuh atau air putih.';
  }
  if (total.natrium > target.natrium * 0.8) {
    return 'Natrium hari ini hampir mencapai patokan. Makan berikutnya sebaiknya rendah garam.';
  }
  if (total.gula > target.gula * 0.8) {
    return 'Gula hari ini hampir mencapai patokan. Untuk minuman berikutnya, pilih yang tanpa gula.';
  }
  return 'Masih dalam patokan. Tambahkan sayur dan protein di makan berikutnya.';
}

function harianLangkah1() {
  if (S.pilih) return tampilPilih();

  const kunci = kunciTanggal();
  const entri = S.catatan[kunci] || [];
  const total = totalHari(kunci);
  const target = targetHarian();
  const tanggal = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });

  let peringatan = '';
  if (entri.length) {
    peringatan = `<div class="note g">${saranBerikutnya(total, target)}</div>`;
  }
  if (target.kalori && total.kalori > target.kalori) {
    peringatan += '<div class="note y">Kalori hari ini sudah di atas perkiraan kebutuhanmu.</div>';
  }

  let slot = '';
  WAKTU_CATAT.forEach(function (waktu, j) {
    const isi = [];
    entri.forEach(function (m, i) {
      if (m.w === j) isi.push({ m: m, i: i });
    });

    let daftar = '';
    isi.forEach(function (x) {
      daftar += `
        <div class="catat-item">
          <span>${esc(x.m.nama)}</span>
          <small>${Math.round(x.m.kalori)} kkal</small>
          <button class="hapus" onclick="hapusCatatan(${x.i})" aria-label="Hapus ${esc(x.m.nama)}">Hapus</button>
        </div>`;
    });

    // rencana dari menu mingguan (hanya sarapan, siang, malam)
    let rencana = '';
    if (j < 3 && !isi.length) {
      const nama = (S.menu[indeksHariIni()] || [])[j];
      if (nama && cariResep(nama)) {
        rencana = `
          <div class="rencana">
            <span>Rencana: ${esc(nama)}</span>
            <button class="ghost kecil" onclick="sudahMakan(${j})">Sudah makan</button>
          </div>`;
      }
    }

    slot += `
      <div class="slot">
        <h3>${waktu}</h3>
        ${daftar}
        ${rencana}
        <button class="tambah" onclick="bukaPilih(${j})">+ Catat makanan</button>
      </div>`;
  });

  return `
    <h2>Hari ini</h2>
    <p class="mut">${tanggal}</p>
    <div class="ringkasan-zat">
      ${batangZat('Kalori', total.kalori, target.kalori, 'kkal')}
      ${batangZat('Gula', total.gula, target.gula, 'g')}
      ${batangZat('Natrium', total.natrium, target.natrium, 'mg')}
    </div>
    ${peringatan}
    <div class="slot-grid">${slot}</div>
    <p class="mut" style="margin-top:14px;">Nilai gizi makanan adalah perkiraan. Natrium hanya dihitung dari makanan yang datanya ada.</p>
    ${catatanMedis()}`;
}

function harianLangkah2() {
  const target = targetHarian();
  const acuan = target.kalori || 2000;
  let baris = '';
  let hariTercatat = 0;
  let jumlahGula = 0;

  for (let i = 0; i < 7; i++) {
    const tanggal = new Date();
    tanggal.setDate(tanggal.getDate() - i);
    const kunci = kunciTanggal(tanggal);
    const jumlah = (S.catatan[kunci] || []).length;
    const total = totalHari(kunci);

    if (jumlah) {
      hariTercatat++;
      jumlahGula += total.gula;
    }

    const label = (i === 0)
      ? 'Hari ini'
      : tanggal.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' });
    const persenAsli = Math.round((total.kalori / acuan) * 100);
    const persen = Math.min(100, persenAsli);
    const kelasBatang = persenAsli > 100 ? 'bad' : (persenAsli > 80 ? 'mid' : 'good');
    const kelasGula = (total.gula > target.gula) ? 'bad' : '';
    const kelasNatrium = (total.natrium > target.natrium) ? 'bad' : '';

    baris += `
      <div class="riwayat">
        <div class="zat-atas">
          <span>${label}</span>
          <b>${jumlah ? Math.round(total.kalori) + ' kkal' : 'belum dicatat'}</b>
        </div>
        <div class="batang"><div class="isi-${kelasBatang}" style="width:${persen}%"></div></div>
        ${jumlah ? `<small class="mut">Gula <b class="${kelasGula}">${Math.round(total.gula)} g</b>, natrium <b class="${kelasNatrium}">${Math.round(total.natrium)} mg</b></small>` : ''}
      </div>`;
  }

  let rata = '';
  if (hariTercatat) {
    rata = `<div class="note g">Rata-rata gula ${Math.round(jumlahGula / hariTercatat)} g per hari tercatat (patokan ${target.gula} g).</div>`;
  }

  return `
    <h2>Riwayat 7 hari</h2>
    <p class="mut">Batang menunjukkan kalori dibandingkan ${target.kalori ? 'perkiraan kebutuhanmu' : '2000 kkal (isi data diri di Profil untuk perkiraan yang lebih pas)'}.</p>
    ${rata}
    ${baris}`;
}

// ===== 12. Fitur: Cek produk =====
function skorProduk(p) {
  let skor = 100;
  skor -= Math.min(40, per100(p, 'gula') * 2);
  skor -= Math.min(30, per100(p, 'natrium') / 30);
  skor -= Math.min(20, per100(p, 'jenuh') * 2.5);
  skor += Math.min(15, per100(p, 'serat') * 3);
  return Math.round(Math.max(0, Math.min(100, skor)));
}

function keteranganSkor(skor) {
  if (skor >= 70) return 'Lumayan sehat';
  if (skor >= 40) return 'Hati-hati';
  return 'Sebaiknya dibatasi';
}

function setStatus(k, teks) {
  S.produk.status[k] = teks;
  const el = $('#status-' + k);
  if (el) el.textContent = teks;
}

// Pencarian online lewat Search-a-licious (Open Food Facts)
async function cariOnline(kata) {
  const alamat = 'https://search.openfoodfacts.org/search?q=' + encodeURIComponent(kata)
    + '&page_size=6&fields=code,product_name,brands,nutriments,ingredients_text';

  const respon = await fetch(alamat);
  if (!respon.ok) throw new Error('kode ' + respon.status);

  const data = await respon.json();
  const daftar = data.hits || data.products || [];

  return daftar.filter(function (p) { return p.product_name; }).map(function (p) {
    const m = p.nutriments || {};

    // natrium dalam mg; kalau hanya ada garam, dikonversi dulu
    let natrium = null;
    if (m.sodium_100g != null) natrium = m.sodium_100g * 1000;
    else if (m.salt_100g != null) natrium = (m.salt_100g / 2.5) * 1000;

    const merek = Array.isArray(p.brands) ? p.brands[0] : String(p.brands || '').split(',')[0];

    return {
      nama: (merek ? merek + ' ' : '') + p.product_name,
      sajian: 100,
      kalori: bulat1(m['energy-kcal_100g']),
      gula: bulat1(m.sugars_100g),
      natrium: bulat1(natrium),
      serat: bulat1(m.fiber_100g),
      jenuh: bulat1(m['saturated-fat_100g']),
      bahan: p.ingredients_text || ''
    };
  });
}

async function cariProduk(k) {
  const kata = S.produk.kata[k].trim();
  if (!kata) return toast('Ketik nama produknya dulu');

  setStatus(k, 'Mencari...');
  const kecil = kata.toLowerCase();

  // 1. daftar produk lokal (isian sendiri di data.js)
  const lokal = PRODUK_LOKAL.filter(function (p) {
    return p.nama.toLowerCase().includes(kecil);
  });

  // 2. database online
  let online = [];
  let catatan = '';
  try {
    online = await cariOnline(kata);
  } catch (e) {
    console.error(e);
    catatan = ' Database online sedang tidak bisa dihubungi (' + e.message + ').';
  }

  S.produk.hasilCari[k] = lokal.concat(online);
  S.produk.status[k] = S.produk.hasilCari[k].length
    ? 'Pilih yang paling cocok:' + catatan
    : 'Produk tidak ditemukan.' + catatan + ' Coba foto label atau isi manual.';
  render();
}

function pilihProduk(k, i) {
  S.produk[k] = Object.assign(produkKosong(), S.produk.hasilCari[k][i]);
  S.produk.status[k] = 'Terisi dari database. Cek lagi angkanya ya.';
  render();
}

// Memperjelas foto sebelum dibaca: ukuran disesuaikan, hitam putih, kontras dinaikkan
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

  const sajian = teks.match(/(?:takaran saji|ukuran sajian|serving size)[^\d\n]{0,20}(\d+(?:\.\d+)?)\s*(?:g|ml)\b/);
  if (sajian) produk.sajian = sajian[1];

  const kalori = teks.match(/(?:energi total|total energi|energi|energy|kalori)[^\d\n]{0,20}(\d+(?:\.\d+)?)\s*(?:kkal|kcal)/);
  if (kalori) produk.kalori = kalori[1];

  const bahan = ambilBahan(teksAsli);
  if (bahan) produk.bahan = bahan;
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

    isiProdukDariTeks(S.produk[k], teks);

    S.produk.status[k] = punyaData(S.produk[k])
      ? 'Foto terbaca. Kalau ada angka yang meleset, buka Perbaiki hasil bacaan.'
      : 'Foto belum terbaca jelas. Coba foto yang lebih terang dan tegak lurus, atau isi manual.';
  } catch (e) {
    console.error(e);
    S.produk.status[k] = 'Foto gagal dibaca. Coba lagi atau isi manual.';
  }
  render();
}

// Hasil bacaan beserta pengecekan langsung dengan profil pengguna
function ringkasProduk(k) {
  const p = S.produk[k];
  if (!punyaData(p)) return '';

  return `
    <div class="stats" style="margin-top:16px;">
      ${kartuStat('Kalori', angka(p.kalori) + ' kkal')}
      ${kartuStat('Gula', angka(p.gula) + ' g')}
      ${kartuStat('Natrium', angka(p.natrium) + ' mg')}
      ${kartuStat('Lemak jenuh', angka(p.jenuh) + ' g')}
    </div>
    ${penilaianProfil(p)}`;
}

// Form yang sama dipakai untuk produk pertama (a) dan kedua (b)
function formProduk(k) {
  const p = S.produk[k];
  const jalur = 'S.produk.' + k;
  const pertama = (k === 'a');

  const kolom = [
    ['gula', 'Gula'],
    ['natrium', 'Natrium'],
    ['serat', 'Serat'],
    ['jenuh', 'Lemak jenuh']
  ];
  let isian = isianBiasa(jalur, 'sajian', 'Ukuran sajian (g)', p.sajian)
            + isianBiasa(jalur, 'kalori', 'Kalori (kkal)', p.kalori);
  kolom.forEach(function (c) {
    isian += isianGizi(p, jalur, c[0], c[1]);
  });

  let daftarCari = '';
  S.produk.hasilCari[k].forEach(function (r, i) {
    daftarCari += `
      <div class="row">
        <span>${esc(r.nama)}</span>
        <button class="pilih" onclick="pilihProduk('${k}', ${i})">Pilih</button>
      </div>`;
  });

  return `
    <h2>${pertama ? 'Produk pertama' : 'Bandingkan dengan produk lain'}</h2>
    <p class="mut">${pertama
      ? 'Foto kemasannya, sisanya otomatis: angka gizi dibaca, lalu langsung dicek dengan pantangan dan kondisimu.'
      : 'Kosongkan kalau kamu hanya ingin mengecek satu produk. Lanjut saja ke langkah berikutnya.'}</p>

    <label class="unggah" for="foto-${k}">
      <b>Ambil atau pilih foto label</b>
      <span>Tabel gizi dan komposisi. Boleh lebih dari satu foto.</span>
    </label>
    <input id="foto-${k}" class="sembunyi" type="file" accept="image/*" multiple
           onchange="bacaFoto('${k}', this.files)">
    <p id="status-${k}" class="mut" style="margin-top:10px;">${S.produk.status[k]}</p>

    <label>Nama produk (opsional, supaya mudah dibedakan)</label>
    <input value="${esc(p.nama)}" oninput="${jalur}.nama = this.value">

    ${ringkasProduk(k)}

    <div class="atau">atau cari lewat nama merek</div>
    <div style="display:flex; gap:8px;">
      <input placeholder="Contoh: Indomie goreng" value="${esc(S.produk.kata[k])}"
             oninput="S.produk.kata.${k} = this.value"
             onkeydown="if (event.key === 'Enter') cariProduk('${k}')">
      <button class="ghost" onclick="cariProduk('${k}')">Cari</button>
    </div>
    ${daftarCari}

    <details class="perbaiki">
      <summary>${punyaData(p) ? 'Perbaiki hasil bacaan' : 'Isi manual'}</summary>
      <div class="grid">${isian}</div>
      <label>Bahan (komposisi)</label>
      <textarea rows="3" oninput="${jalur}.bahan = this.value">${esc(p.bahan)}</textarea>
    </details>`;
}

function produkLangkah1() { return formProduk('a'); }
function produkLangkah2() { return formProduk('b'); }

// Kotak "Catat sebagai makanku" di halaman hasil
function kotakCatat(k) {
  const p = S.produk[k];
  if (p.kalori === '' || p.kalori === undefined) {
    return '<p class="mut">Isi kalori di Perbaiki hasil bacaan kalau mau mencatat produk ini sebagai makananmu.</p>';
  }

  let porsi = '';
  [0.5, 1, 2, 3].forEach(function (x) {
    porsi += `<option value="${x}" ${x === 1 ? 'selected' : ''}>${x} sajian</option>`;
  });
  let waktu = '';
  WAKTU_CATAT.forEach(function (w, j) {
    waktu += `<option value="${j}" ${j === 3 ? 'selected' : ''}>${w}</option>`;
  });

  return `
    <div class="catat-produk">
      <select id="porsi-${k}" aria-label="Jumlah sajian">${porsi}</select>
      <select id="waktu-${k}" aria-label="Waktu makan">${waktu}</select>
      <button class="btn" onclick="catatProduk('${k}')">Catat sebagai makanku</button>
    </div>`;
}

function catatProduk(k) {
  const p = S.produk[k];
  simpanEntri({
    nama: p.nama || 'Produk kemasan',
    kalori: p.kalori,
    gula: p.gula,
    natrium: p.natrium,
    jenuh: p.jenuh,
    tag: tagDariTeks(p.bahan, angka(p.gula), 10)
  }, Number($('#waktu-' + k).value), Number($('#porsi-' + k).value));

  toast('Tercatat di Hari ini');
  S.tab = 'harian';
  S.langkah.harian = 0;
  animasiBerikutnya = true;
  render();
}

function hasilTunggal(k) {
  const p = S.produk[k];
  const skor = skorProduk(p);

  return `
    <div class="score">
      <span>${esc(p.nama || 'Produk pertama')}</span>
      <b>${skor}</b>
      <span>${keteranganSkor(skor)}</span>
    </div>
    <div class="stats">
      ${kartuStat('Kalori', angka(p.kalori) + ' kkal')}
      ${kartuStat('Gula', angka(p.gula) + ' g')}
      ${kartuStat('Natrium', angka(p.natrium) + ' mg')}
      ${kartuStat('Serat', angka(p.serat) + ' g')}
      ${kartuStat('Lemak jenuh', angka(p.jenuh) + ' g')}
    </div>
    ${penilaianProfil(p)}
    ${kotakCatat(k)}`;
}

function hasilBanding() {
  const A = S.produk.a;
  const B = S.produk.b;
  const skorA = skorProduk(A);
  const skorB = skorProduk(B);
  const bentrokA = cekPantangan(tagDariTeks(A.bahan, angka(A.gula), 10)).concat(kondisiBentrok(A));
  const bentrokB = cekPantangan(tagDariTeks(B.bahan, angka(B.gula), 10)).concat(kondisiBentrok(B));

  // Pemenang: yang lebih sedikit bentrok dulu, baru skor
  let menang = null;
  if (bentrokA.length !== bentrokB.length) {
    menang = (bentrokA.length < bentrokB.length) ? 'a' : 'b';
  } else if (skorA !== skorB) {
    menang = (skorA > skorB) ? 'a' : 'b';
  }

  // Alasan: bagian yang lebih unggul dari produk pemenang (per 100 g)
  const alasan = [];
  if (menang) {
    const W = S.produk[menang];
    const K = S.produk[menang === 'a' ? 'b' : 'a'];
    [
      ['gula', 'gulanya lebih rendah', false, 'g'],
      ['natrium', 'natriumnya lebih rendah', false, 'mg'],
      ['jenuh', 'lemak jenuhnya lebih rendah', false, 'g'],
      ['serat', 'seratnya lebih tinggi', true, 'g']
    ].forEach(function (b) {
      const selisih = b[2]
        ? per100(W, b[0]) - per100(K, b[0])
        : per100(K, b[0]) - per100(W, b[0]);
      if (selisih > 0) alasan.push(b[1] + ' (' + bulat1(selisih) + ' ' + b[3] + ')');
    });
  }

  const kartu = function (p, skor, bentrok) {
    const peringatan = bentrok.length ? `<small class="bad">Bentrok: ${bentrok.join(', ')}</small>` : '';
    return `
      <div class="score" style="margin:0; padding:14px;">
        <span>${esc(p.nama || 'Produk')}</span>
        <b style="font-size:40px;">${skor}</b>
        ${peringatan}
      </div>`;
  };

  // Data yang belum lengkap membuat kesimpulan belum pasti
  const adaProfil = S.profil.length || S.kondisi.length;
  const belumPasti = adaProfil && ((A.bahan || '').trim().length < 5 || (B.bahan || '').trim().length < 5);
  const janggal = periksaAngka(A).concat(periksaAngka(B));
  const adil = angka(A.sajian) > 0 && angka(B.sajian) > 0;

  let kesimpulan;
  let kelas = 'g';
  if (menang) {
    kesimpulan = 'Pilih ' + esc(S.produk[menang].nama || 'produk ini') + '.';
    if (bentrokA.length !== bentrokB.length) kesimpulan += ' Lebih sesuai dengan pantangan dan kondisimu.';
    if (alasan.length) kesimpulan += ' Alasannya: ' + alasan.join(', ') + '.';
  } else {
    kesimpulan = 'Skor kedua produk sama. Pilih sesuai seleramu.';
    kelas = 'y';
  }
  if (belumPasti) {
    kesimpulan += ' Tapi daftar bahan salah satu produk belum ada, jadi kecocokan dengan profilmu belum bisa dipastikan.';
    kelas = 'y';
  }
  if (janggal.length) {
    kesimpulan += ' Ada angka yang terlihat tidak wajar (' + janggal.join(', ') + '), cek lagi.';
    kelas = 'y';
  }

  const baris = [['Kalori (kkal)', 'kalori'], ['Gula (g)', 'gula'], ['Natrium (mg)', 'natrium'], ['Serat (g)', 'serat'], ['Lemak jenuh (g)', 'jenuh']];
  let tabel = '';
  baris.forEach(function (b) {
    tabel += `
      <div class="row">
        <b>${bulat1(per100(A, b[1])) || 0}</b>
        <span class="mut" style="margin:0;">${b[0]}</span>
        <b>${bulat1(per100(B, b[1])) || 0}</b>
      </div>`;
  });

  return `
    <div class="grid">${kartu(A, skorA, bentrokA)}${kartu(B, skorB, bentrokB)}</div>
    <div class="note ${kelas}">${kesimpulan}</div>
    ${penilaianProfil(A, A.nama || 'Produk pertama')}
    ${penilaianProfil(B, B.nama || 'Produk kedua')}
    <div style="margin-top:12px;">${tabel}</div>
    <p class="mut" style="margin-top:12px;">${adil
      ? 'Angka di tabel sudah disamakan per 100 g.'
      : 'Ukuran sajian belum diisi di salah satu produk, jadi perbandingan mungkin kurang adil. Isi di Perbaiki hasil bacaan.'}</p>
    ${kotakCatat('a')}
    ${kotakCatat('b')}`;
}

function produkLangkah3() {
  if (!punyaData(S.produk.b)) {
    return `
      <h2>Hasil</h2>
      ${hasilTunggal('a')}
      <p class="mut" style="margin-top:12px;">Skor memakai angka per 100 g kalau ukuran sajian terbaca. Mau membandingkan? Kembali satu langkah dan tambahkan produk kedua.</p>
      ${catatanMedis()}`;
  }
  return `<h2>Perbandingan</h2>${hasilBanding()}${catatanMedis()}`;
}

function resetProduk() {
  S.produk = produkBaru();
  S.langkah.produk = 0;
  render();
}

// ===== 13. Fitur: Menu mingguan =====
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
  if (temuan.some(function (t) { return t.tingkat === 'hindari'; })) return -1;

  return temuan.length;
}

// Resep yang cocok untuk satu waktu makan (j: 0 sarapan, 1 siang, 2 malam)
function resepCocok(j) {
  return semuaResep().filter(function (r) {
    if (r.bawaan && r.waktu !== WAKTU_KODE[j]) return false;
    return nilaiResep(r) >= 0;
  });
}

// Memilih satu resep. bolehSama: boleh sama dengan "kecuali" kalau tidak ada pilihan lain
function pilihResep(j, pemakaian, kecuali, bolehSama) {
  const kandidat = resepCocok(j).map(function (r) {
    return { resep: r, nilai: nilaiResep(r), dipakai: pemakaian[r.nama] || 0, acak: Math.random() };
  });

  let pilihan = kandidat.filter(function (k) { return k.resep.nama !== kecuali; });
  if (!pilihan.length && bolehSama) pilihan = kandidat;
  if (!pilihan.length) return null;

  // utamakan yang paling sedikit catatan, lalu yang paling jarang dipakai
  pilihan.sort(function (a, b) {
    return (a.nilai - b.nilai) || (a.dipakai - b.dipakai) || (a.acak - b.acak);
  });
  return pilihan[0].resep;
}

function buatMenuSeminggu() {
  const menu = {};
  const pemakaian = {};

  for (let hari = 0; hari < 7; hari++) {
    menu[hari] = [];
    for (let j = 0; j < 3; j++) {
      // hindari resep yang sama dengan kemarin di waktu makan yang sama
      const kemarin = (hari > 0) ? menu[hari - 1][j] : '';
      const resep = pilihResep(j, pemakaian, kemarin, true);
      menu[hari].push(resep ? resep.nama : '');
      if (resep) pemakaian[resep.nama] = (pemakaian[resep.nama] || 0) + 1;
    }
  }

  S.menu = menu;
  S.belanjaCek = {};
  simpan('menu');
  simpan('prefMenu');
  simpan('belanjaCek');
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

  const baru = pilihResep(j, pemakaian, S.menu[hari][j], false);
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

  Object.values(S.menu).forEach(function (menuHari) {
    menuHari.forEach(function (namaResep) {
      const resep = cariResep(namaResep);
      if (!resep) return;
      resep.bahan.forEach(function (b) {
        const gram = (b.gram / resep.porsi) * S.prefMenu.orang;
        total[b.index] = (total[b.index] || 0) + gram;
      });
    });
  });

  return Object.keys(total).map(function (i) {
    return { nama: DAFTAR_BAHAN[i].nama, gram: total[i] };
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

function centangBelanja(nama, nilai) {
  S.belanjaCek[nama] = nilai;
  simpan('belanjaCek');
  render();
}

function menuLangkah1() {
  let chip = '';
  DAFTAR_BAHAN.forEach(function (b) {
    if (b.nama === 'Minyak goreng' || b.nama === 'Gula pasir') return;
    const aktif = S.prefMenu.tidakSuka.includes(b.nama) ? 'on' : '';
    chip += `<button class="chip ${aktif}" onclick="ubahTidakSuka('${b.nama}')">${b.nama}</button>`;
  });

  const catatan = adaMenu()
    ? '<div class="note y">Menu minggu ini sudah ada. Tekan Lanjut untuk melihatnya, atau ubah pilihan di sini lalu tekan Susun ulang semua di langkah berikutnya.</div>'
    : '';

  return `
    <h2>Menu seminggu untukmu</h2>
    <p class="mut">NutriMate menyusunkan menu dari resep yang aman untuk pantangan dan kondisimu. Kamu cukup isi dua hal ini.</p>

    <label>Untuk berapa orang?</label>
    <input type="number" min="1" max="10" value="${S.prefMenu.orang}" style="max-width:140px;"
           oninput="S.prefMenu.orang = Math.min(10, Math.max(1, Number(this.value) || 1))">

    <label>Bahan yang tidak kamu suka (opsional)</label>
    <div class="chips">${chip}</div>
    ${catatan}`;
}

function menuLangkah2() {
  if (!adaMenu()) {
    return `
      <h2>Belum ada menu yang cocok</h2>
      <p class="mut">Belum ada resep yang cocok dengan pantangan dan kondisimu. Coba kurangi bahan yang tidak disukai, atau buat resep sendiri di tab Resep.</p>`;
  }

  const target = targetHarian();
  const terbatas = [0, 1, 2].some(function (j) { return resepCocok(j).length < 3; });
  const peringatan = terbatas
    ? '<div class="note y">Pilihan menu terbatas karena pantangan dan kondisimu, jadi ada menu yang berulang. Tambah resep sendiri di tab Resep supaya lebih bervariasi.</div>'
    : '';

  let kartu = '';
  HARI.forEach(function (namaHari, hari) {
    const menuHari = S.menu[hari] || ['', '', ''];
    let baris = '';
    let kalori = 0;

    WAKTU_MAKAN.forEach(function (waktu, j) {
      const resep = cariResep(menuHari[j]);
      if (resep) kalori += hitungGizi(resep.bahan, resep.porsi).kalori;
      baris += `
        <div class="menu-baris">
          <small>${waktu}</small>
          <span>${resep ? esc(resep.nama) : 'Belum ada yang cocok'}</span>
          <button class="ganti" onclick="gantiMenu(${hari}, ${j})">Ganti</button>
        </div>`;
    });

    const dari = target.kalori ? ' dari sekitar ' + target.kalori : '';
    kartu += `
      <div class="menu-hari">
        <h3>${namaHari}</h3>
        ${baris}
        <p class="kalori">${Math.round(kalori)} kkal${dari}</p>
      </div>`;
  });

  return `
    <h2>Menu seminggumu</h2>
    <p class="mut">Tidak cocok dengan satu menu? Tekan Ganti. Kalau sudah makan, catat dari tab Hari ini.</p>
    ${peringatan}
    <button class="ghost kecil" style="margin:0 0 14px;" onclick="susunUlang()">Susun ulang semua</button>
    <div class="menu-grid">${kartu}</div>`;
}

function menuLangkah3() {
  const daftar = hitungBelanja();

  if (!daftar.length) {
    return `
      <h2>Daftar belanja</h2>
      <p class="mut">Belum ada menu, jadi belum ada yang perlu dibeli.</p>`;
  }

  let isi = '';
  daftar.forEach(function (b) {
    const dicentang = S.belanjaCek[b.nama];
    isi += `
      <div class="row">
        <label class="cek ${dicentang ? 'dicentang' : ''}">
          <input type="checkbox" ${dicentang ? 'checked' : ''} onchange="centangBelanja('${b.nama}', this.checked)">
          <span>${b.nama}</span>
        </label>
        <b>${tulisBerat(b.gram)}</b>
      </div>`;
  });

  return `
    <h2>Daftar belanja seminggu</h2>
    <p class="mut">Untuk ${S.prefMenu.orang} orang. Centang yang sudah dibeli.</p>
    ${isi}
    <button class="ghost kecil" onclick="salinBelanja()">Salin daftar</button>`;
}

function selesaiMenu() {
  S.langkah.menu = 0;
  toast('Menu mingguan tersimpan');
  render();
}

// ===== 14. Fitur: Profil =====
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
  const t = S.tubuh;
  const opsi = function (nilai, daftar) {
    return daftar.map(function (x) {
      return `<option value="${x[0]}" ${nilai === x[0] ? 'selected' : ''}>${x[1]}</option>`;
    }).join('');
  };

  return `
    <h2>Data dirimu (opsional)</h2>
    <p class="mut">Dipakai untuk memperkirakan kebutuhan kalori harian. Rumusnya untuk dewasa (18 tahun ke atas). Boleh dikosongkan.</p>
    <div class="grid">
      ${isianBiasa('S.tubuh', 'usia', 'Usia (tahun)', t.usia)}
      <div>
        <label>Jenis kelamin</label>
        <select onchange="S.tubuh.jk = this.value">
          ${opsi(t.jk, [['', 'Pilih'], ['P', 'Perempuan'], ['L', 'Laki-laki']])}
        </select>
      </div>
      ${isianBiasa('S.tubuh', 'tinggi', 'Tinggi (cm)', t.tinggi)}
      ${isianBiasa('S.tubuh', 'berat', 'Berat (kg)', t.berat)}
      <div>
        <label>Aktivitas</label>
        <select onchange="S.tubuh.aktif = this.value">
          ${opsi(t.aktif, [['', 'Pilih'], ['jarang', 'Jarang olahraga'], ['sedang', 'Olahraga 1 sampai 3 kali seminggu'], ['aktif', 'Olahraga 3 sampai 5 kali seminggu']])}
        </select>
      </div>
    </div>
    <p class="mut" style="margin-top:14px;">Hasilnya perkiraan kebutuhan kalori untuk menjaga berat badan, bukan program diet.</p>`;
}

function profilLangkah3() {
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
      kondisi += `<div class="note y"><b>${nama}</b><br>${KONDISI[nama].saran}</div>`;
    });
  }

  const kalori = kebutuhanKalori();
  const target = kalori
    ? `<div class="note g">Perkiraan kebutuhan kalorimu sekitar ${kalori} kkal per hari.</div>`
    : '<p class="mut" style="margin-top:12px;">Isi data diri (usia 18 tahun ke atas) kalau mau melihat perkiraan kebutuhan kalori.</p>';

  return `
    <h2>Ringkasan</h2>
    <p class="mut">Ini dipakai untuk mengecek produk, resep, menu, dan catatan harian.</p>
    ${pantangan}
    ${kondisi}
    ${target}
    ${catatanMedis()}`;
}

function ubahPantangan(nama) {
  const posisi = S.profil.indexOf(nama);
  if (posisi < 0) S.profil.push(nama);
  else S.profil.splice(posisi, 1);
  render();
}

function ubahKondisi(nama) {
  const posisi = S.kondisi.indexOf(nama);
  if (posisi < 0) S.kondisi.push(nama);
  else S.kondisi.splice(posisi, 1);
  render();
}

function simpanProfil() {
  simpan('profil');
  simpan('kondisi');
  simpan('tubuh');
  S.langkah.profil = 0;
  toast('Profil tersimpan');
  render();
}

// ===== 15. Halaman sebelum login =====
function gulirKe(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function tampilkanBeranda() {
  $('#app').innerHTML = `
    <div class="beranda">
      <header class="beranda-atas">
        <span class="logo"><img src="logo.svg" alt="" width="30" height="30">NutriMate</span>
          <nav class="menu-atas">
          <a href="#" onclick="gulirKe('f-harian'); return false;">Hari ini</a>
          <a href="#" onclick="gulirKe('f-produk'); return false;">Cek produk</a>
          <a href="#" onclick="gulirKe('f-menu'); return false;">Resep</a>
          <a href="#" onclick="gulirKe('f-menu'); return false;">Menu mingguan</a>
          <a href="#" onclick="gulirKe('f-profil'); return false;">Profil</a>
        </nav>
        <div class="aksi">
          <button class="ghost" onclick="keAuth('masuk')">Masuk</button>
          <button class="btn" onclick="keAuth('daftar')">Daftar gratis</button>
        </div>
      </header>

            <section class="hero-split">
        <div class="hero-kiri">
          <span class="hero-kicker">Cek makanan dengan lebih tenang</span>
          <h1>Makan lebih tenang, <span>sesuai kondisimu</span></h1>
          <p>NutriMate membantu kamu memeriksa apakah makanan dan produk kemasan cocok dengan alergi, pola makan, dan kondisi kesehatanmu, lalu mencatat makan harianmu dengan cepat.</p>
          <div class="aksi">
            <button class="btn" onclick="keAuth('daftar')">Mulai sekarang</button>
            <button class="ghost" onclick="keAuth('masuk')">Sudah punya akun</button>
          </div>
        </div>
        <div class="hero-kanan">
          <div class="mockup-card">
            <div class="mockup-top">
              <span class="mockup-label">Contoh tampilan</span>
              <span class="mockup-pill aman">Cocok</span>
            </div>
            <div class="mockup-judul">Hasil cek produk</div>
            <div class="mockup-skor">
              <strong>78</strong>
              <div><span>Lumayan sehat</span><br><small>Skor per 100 g</small></div>
            </div>
            <div class="mockup-baris"><span>Gula</span><b>4 g</b></div>
            <div class="mockup-baris"><span>Natrium</span><b>210 mg</b></div>
            <div class="mockup-baris"><span>Serat</span><b>3 g</b></div>
            <div class="mockup-note">Tidak ditemukan bahan pantanganmu di komposisi yang terbaca.</div>
          </div>
        </div>
      </section>

      <section class="bagian" id="fitur">
        <h2>Apa yang bisa kamu lakukan</h2>
        <div class="kartu-grid">
          <div class="kartu-info" id="f-produk">
            <h3>Cek produk kemasan</h3>
            <p>Foto tabel gizi dan komposisi. NutriMate membaca angkanya, mengecek bahan dengan profilmu, dan bisa membandingkan dua produk di rak toko.</p>
          </div>
          <div class="kartu-info" id="f-harian">
            <h3>Catatan makan harian</h3>
            <p>Catat makan dengan dua sampai tiga ketukan, lihat gula dan natrium dibandingkan patokan harian, dan dapat saran untuk makan berikutnya.</p>
          </div>
          <div class="kartu-info" id="f-menu">
            <h3>Menu mingguan otomatis</h3>
            <p>Menu disusun dari resep yang aman untukmu, lengkap dengan daftar belanja yang bisa dicentang. Kamu juga bisa memasukkan resepmu sendiri untuk melihat perkiraan gizinya.</p>
          </div>
          <div class="kartu-info" id="f-profil">
            <h3>Profil yang personal</h3>
            <p>Pilih alergi, pola makan, dan kondisi seperti diabetes atau maag. Semua fitur menyesuaikan.</p>
          </div>
        </div>
      </section>

      <section class="bagian" id="cara">
        <h2>Cara kerjanya</h2>
        <div class="kartu-grid langkah-grid">
          <div class="kartu-info"><span class="kartu-num">Langkah 1</span><h3>Isi profilmu</h3><p>Pilih pantangan dan kondisimu. Cukup sekali.</p></div>
          <div class="kartu-info"><span class="kartu-num">Langkah 2</span><h3>Foto atau catat</h3><p>Foto label produk atau catat makananmu hari ini.</p></div>
          <div class="kartu-info"><span class="kartu-num">Langkah 3</span><h3>Lihat hasilnya</h3><p>Dapat penilaian cocok, tidak cocok, atau belum bisa dipastikan, plus alasannya.</p></div>
        </div>
      </section>

      <section class="catatan-bawah" id="catatan">
        <b>Yang perlu kamu tahu</b><br>
        Hasil NutriMate adalah perkiraan dan bukan pengganti saran dokter atau ahli gizi. Foto label dibaca langsung di browsermu, dan hasil bacaan selalu bisa kamu koreksi. Data profil dan catatanmu tersimpan di akunmu dan hanya bisa dibuka oleh akunmu.
      </section>

      <p class="beranda-kaki">NutriMate</p>
    </div>`;
}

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
      <p class="ganti-mode" style="font-weight:400;" onclick="S.halaman = 'beranda'; render();">Kembali ke beranda</p>
    </div>`;
}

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
      <p class="mut" style="text-align:center; margin:14px 0 0;">
        Masuk sebagai ${esc(S.user.email)}.
        <a href="#" onclick="keluar(); return false;" style="color:var(--ungu); font-weight:600;">Keluar</a>
      </p>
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

// ===== 16. Tampilan utama dan navigasi =====
const TAMPILAN = {
  harian: [harianLangkah1, harianLangkah2],
  produk: [produkLangkah1, produkLangkah2, produkLangkah3],
  menu:   [menuLangkah1, menuLangkah2, menuLangkah3],
  resep:  [resepLangkah1, resepLangkah2, resepLangkah3],
  profil: [profilLangkah1, profilLangkah2, profilLangkah3]
};

// Animasi geser hanya dimainkan saat pindah tab atau langkah
let animasiBerikutnya = false;

// Panel kanan: ringkasan pantangan dan kondisi yang sedang aktif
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

  if (S.tab === 'harian') {
    const t = targetHarian();
    judul = 'Patokan harianmu';
    isi = `
      <p>Gula: maksimal ${t.gula} g.</p>
      <p>Natrium: maksimal ${t.natrium} mg.</p>
      <p>${t.kalori ? 'Kalori: sekitar ' + t.kalori + ' kkal.' : 'Kalori: isi data diri di Profil.'}</p>
      <p>Ini patokan umum, bukan anjuran medis.</p>`;

  } else if (S.tab === 'produk') {
    judul = 'Cara menilai';
    isi = '<p>Skor dihitung dari gula, natrium, lemak jenuh, dan serat per 100 g. Produk yang bentrok dengan profilmu selalu kalah, apa pun skornya.</p><p>Kalau datanya belum lengkap, hasilnya ditandai belum bisa dipastikan, bukan aman.</p>';

  } else if (S.tab === 'menu') {
    judul = 'Progres minggu ini';
    const terisi = Object.keys(S.menu).filter(function (hari) {
      return S.menu[hari].some(function (resep) { return resep; });
    }).length;
    isi = `<p>${terisi} dari 7 hari sudah ada menunya.</p><p>Resep buatanmu: ${S.resep.length}.</p>`;

  } else if (S.tab === 'resep') {
    judul = 'Bahan yang perlu diperhatikan';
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

  } else if (S.tab === 'profil') {
    judul = 'Kenapa ini penting';
    isi = '<p>Profilmu dipakai di semua fitur: produk, resep, menu, dan catatan harian otomatis memberi peringatan kalau ada yang tidak cocok.</p>';
  }

  return `<div class="panel"><h3>${judul}</h3>${isi}</div>`;
}

function render() {
  // Belum login: beranda atau halaman masuk
  if (!S.user) {
    if (S.halaman === 'beranda') tampilkanBeranda();
    else tampilkanAuth();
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
        ${panelTambahan()}
      </aside>
    </div>`;
}

function pindahTab(nama) {
  S.tab = nama;
  S.pilih = null;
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

  // Pengecekan sebelum pindah ke langkah berikutnya
  if (S.tab === 'harian') S.pilih = null;

  if (S.tab === 'produk' && langkah === 0 && !punyaData(S.produk.a)) {
    return toast('Foto labelnya atau cari produknya dulu ya');
  }
  if (S.tab === 'resep' && langkah === 0 && !S.draf.nama.trim()) {
    return toast('Isi nama resep dulu ya');
  }
  if (S.tab === 'resep' && langkah === 1 && !S.draf.bahan.length) {
    return toast('Tambah minimal satu bahan');
  }
  if (S.tab === 'menu' && langkah === 0 && !adaMenu()) {
    buatMenuSeminggu();
    toast('Menu seminggu sudah disusun');
  }

  S.langkah[S.tab]++;
  animasiBerikutnya = true;
  render();
  window.scrollTo(0, 0);
}

// ===== 17. Jalankan saat halaman dibuka =====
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