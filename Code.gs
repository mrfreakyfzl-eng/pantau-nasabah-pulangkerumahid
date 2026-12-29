/**
 * PANTAU NASABAH KPR - penghubung web <-> Google Spreadsheet.
 * Tempel di: Spreadsheet > Ekstensi > Apps Script. Langkah lengkap ada di README.md.
 */

// Tab yang dibaca dan diisi oleh web. Ganti di sini kalau nama tabnya berubah.
var NAMA_TAB_NASABAH = 'Isian Staging Marketing';
// Ringkasan kebutuhan nasabah diambil dari tab ini, dicocokkan lewat nomor HP (hanya dibaca).
var NAMA_TAB_CALON = 'Daftar Calon Nasabah';
var ZONA = 'Asia/Jakarta'; // semua jam di web memakai WIB

var TAB = { riwayat: 'Riwayat Update', ceklis: 'Checklist Berkas', master: 'Master Berkas', faq: 'FAQ', marketing: 'Daftar Marketing' };
var HARI_TANPA_KABAR = 14;
var VERSI = 7; // terlihat saat URL /exec dibuka
var SIMPANAN_DETIK = 300; // salinan sementara supaya web cepat; dibuang tiap ada perubahan
var FORMAT_WAKTU = 'dd/MM/yyyy HH:mm';

var KOLOM = {
  id: [/^id( nasabah)?$/],
  nama: [/^nama (lengkap )?(calon )?(nasabah|debitur|customer|konsumen|klien)/, /^(calon )?(nasabah|debitur|customer|konsumen|klien)$/, /^nama( lengkap)?$/],
  marketing: [/^(nama )?(marketing|sales|ao|pic)( |$)/, /marketing/],
  status: [/^status staging$/, /^staging$/, /staging/, /^status$/],
  update: [/^update terakhir$/, /^(tanggal|tgl|waktu).*update/, /^last update/, /follow ?up terakhir/],
  kondisi: [/^update kondisi/, /^kondisi/, /^catatan/],
  rencana: [/^rencana tindak lanjut/, /^tindak lanjut/],
  hp: [/(hp|whatsapp|wa|telepon|telp)( |$)/]
};
var KOLOM_BARU = { id: 'ID Nasabah', status: 'Status Staging', update: 'Update Terakhir', kondisi: 'Update Kondisi dengan Nasabah', rencana: 'Rencana Tindak Lanjut oleh Marketing' };

var STAGING_BAWAAN = ['Masih tahap follow up', 'Sudah simulasi', 'Sudah BI checking', 'Sudah pemberkasan', 'Approval'];
var STAGING_DIAM = 'Tidak merespon selama 2 minggu';

var MASTER_BAWAAN = [
  ['Data Pribadi', 'Formulir pengajuan pembiayaan', 'Formulir disediakan oleh bank', 'Ya'],
  ['Data Pribadi', 'KTP pemohon / pasangan', '', 'Ya'],
  ['Data Pribadi', 'KK terbaru', '', 'Ya'],
  ['Data Pribadi', 'NPWP pribadi', '', 'Ya'],
  ['Data Pribadi', 'Buku nikah / akta cerai / akta pisah harta', 'Sesuai status nasabah', 'Ya'],
  ['Data Pribadi', 'Data pasangan (joint income)', 'Hanya jika penghasilan digabung', 'Tidak'],
  ['Data Rumah (Agunan)', 'Sertifikat SHM', '', 'Ya'],
  ['Data Rumah (Agunan)', 'IMB / PBG', '', 'Ya'],
  ['Data Rumah (Agunan)', 'PBB tahun terakhir', '', 'Ya'],
  ['Data Penghasilan', 'Karyawan tetap', 'Syarat untuk takeover KPR', 'Ya'],
  ['Data KPR Lama', 'Surat keterangan sisa pokok / pelunasan', 'Dari bank sebelumnya', 'Ya'],
  ['Data KPR Lama', 'SP3 bank sebelumnya', '', 'Ya'],
  ['Data KPR Lama', 'Info sisa tenor dan cicilan per bulan', '', 'Ya']
];

var FAQ_BAWAAN = [
  ['Syarat', 'Apa syarat utama takeover KPR?', 'Pemohon karyawan tetap, rumah sudah bersertifikat SHM, cicilan KPR saat ini lancar, dan hasil BI checking baik. Keputusan akhir tetap dari bank.'],
  ['Syarat', 'Karyawan kontrak bisa takeover?', 'Belum bisa. Untuk takeover KPR, pemohon harus karyawan tetap.'],
  ['Syarat', 'Rumah masih PPJB atau AJB, bisa diproses?', 'Belum bisa. Sertifikat harus sudah SHM. Nasabah bisa dihubungi lagi setelah SHM terbit.'],
  ['Syarat', 'BI checking jelek, pernah menunggak, atau kolektibilitas 5, apakah bisa?', 'Belum dapat diproses.'],
  ['Syarat', 'Pernah restrukturisasi, apakah bisa?', 'Belum dapat diproses.'],
  ['Syarat', 'Pasangan bermasalah di SLIK, apakah masih bisa?', 'Bisa dicoba dengan pengajuan single income (penghasilan pemohon saja). Konsultasikan dulu karena ada kendala SLIK pasangan.'],
  ['Syarat', 'KPR atas nama orang lain (anak, kakak, pihak pertama), bisa?', 'Perlu dicek per kasus. Contoh yang pernah dijawab: KPR orang tua diajukan atas nama anak bisa lewat jual beli dari orang tua ke anak. Tanyakan dulu ke admin.'],
  ['Bank asal', 'Takeover-nya ke bank apa?', 'Ke BSI (Bank Syariah Indonesia).'],
  ['Bank asal', 'KPR saya sudah di BSI, bisa takeover?', 'Belum bisa dibantu, karena program ini memindahkan KPR dari bank lain ke BSI.'],
  ['Bank asal', 'Bisa takeover dari BPR?', 'Bisa, selama fasilitas yang berjalan sekarang adalah cicilan KPR.'],
  ['Bank asal', 'Cicilan KUR bisa di-takeover?', 'Saat ini belum bisa.'],
  ['Biaya', 'Berapa bunganya?', 'Pembiayaan syariah memakai margin, bukan bunga. Besarnya dijelaskan lewat simulasi sesuai data nasabah.'],
  ['Biaya', 'Apa saja biaya awalnya?', 'Tergantung nilai pembiayaan dan ketentuan bank. Rinciannya disampaikan setelah simulasi.'],
  ['Biaya', 'Bisa sekalian tambah dana (top up)?', 'Memungkinkan jika syarat terpenuhi. Catat jumlah yang diminta, lalu buatkan simulasi.'],
  ['Biaya', 'Simulasinya bayar?', 'Tidak, simulasi dan konsultasi gratis.'],
  ['Proses', 'Bagaimana prosesnya?', 'Konsultasi dan isi data, simulasi angsuran, BI checking, pemberkasan, lalu approval dari bank.'],
  ['Proses', 'Data apa yang dibutuhkan untuk simulasi?', 'Nama, nomor WA, bank KPR saat ini, sisa pokok, angsuran per bulan, sisa tenor, dan lokasi rumah.'],
  ['Proses', 'Berapa lama prosesnya?', '[Isi oleh admin: lama proses sampai approval]'],
  ['Wilayah', 'Di luar Jabodetabek bisa?', 'Layanan utama Jabodetabek. Area Bandung pernah dibantu. Untuk Cirebon, Sidoarjo, Pekanbaru, dan Kalimantan Selatan, arahkan ke cabang BSI terdekat. Selain itu tanyakan ke admin.'],
  ['Berkas', 'Data pribadi apa yang perlu disiapkan?', 'Formulir pengajuan pembiayaan (disediakan bank), KTP pemohon / pasangan, KK terbaru, NPWP pribadi, dan buku nikah / akta cerai / akta pisah harta. Jika joint income, data pasangan ikut dilampirkan.'],
  ['Berkas', 'Dokumen rumah apa yang dibutuhkan?', 'Sertifikat SHM, IMB / PBG, dan PBB tahun terakhir.'],
  ['Berkas', 'Dokumen apa yang diminta dari bank lama?', 'Surat keterangan sisa pokok / pelunasan, SP3 dari bank sebelumnya, serta info sisa tenor dan cicilan per bulan.']
];

/* ================= MENU DI SPREADSHEET ================= */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Pantau KPR')
    .addItem('1. Siapkan spreadsheet', 'siapkan')
    .addItem('2. Lihat kode akses', 'lihatKode')
    .addItem('3. Buat PIN tiap marketing', 'buatPinMarketing')
    .addItem('Ganti kode tim', 'gantiKodeTim')
    .addItem('Ganti PIN admin', 'gantiPinAdmin')
    .addToUi();
}

/** Aman dijalankan berulang: hanya menambah yang belum ada, tidak menghapus data. */
function siapkan() {
  var ss = SpreadsheetApp.getActive();
  buatTab_(ss, TAB.riwayat, ['Waktu Update', 'Dicatat Pada', 'Marketing', 'ID Nasabah', 'Nama Nasabah', 'Status Staging', 'Kondisi Nasabah', 'Rencana Tindak Lanjut', 'Kelengkapan Berkas']);
  buatTab_(ss, TAB.ceklis, ['ID Nasabah', 'Nama Nasabah', 'Marketing', 'Kelengkapan', 'Update Terakhir']);
  buatTab_(ss, TAB.master, ['Kelompok', 'Berkas', 'Keterangan', 'Wajib'], MASTER_BAWAAN);
  buatTab_(ss, TAB.faq, ['Kategori', 'Pertanyaan', 'Jawaban'], FAQ_BAWAAN);
  buatTab_(ss, TAB.marketing, ['Nama Marketing', 'PIN']);

  var u = cariUtama_(ss);
  if (!u) {
    throw new Error('Tab "' + NAMA_TAB_NASABAH + '" tidak ada, atau tidak punya kolom Nama Nasabah dan Marketing.');
  }
  Object.keys(KOLOM_BARU).forEach(function (k) {
    if (u.kol[k] === undefined) {
      var c = u.header.length + 1;
      if (c > u.sheet.getMaxColumns()) u.sheet.insertColumnAfter(u.sheet.getMaxColumns());
      u.sheet.getRange(u.baris, c - 1).copyTo(u.sheet.getRange(u.baris, c)); // ikut gaya judul kolom sebelahnya
      u.sheet.getRange(u.baris, c).setValue(KOLOM_BARU[k]);
      u = cariUtama_(ss);
    }
  });

  var st = staging_(ss);
  if (st.sheet && st.baru) {
    // Disisipkan sebagai baris baru supaya tabel di bawahnya tidak tertimpa
    st.sheet.insertRowAfter(st.barisBaru - 1);
    st.sheet.getRange(st.barisBaru - 1, 1, 1, st.sheet.getLastColumn()).copyTo(st.sheet.getRange(st.barisBaru, 1));
    var diam = st.daftar[st.daftar.length - 1];
    st.sheet.getRange(st.barisBaru, st.kolom, 1, 3).setValues([[diam.kode, diam.nama, diam.ket]]);
    var beku = u.sheet.getFrozenRows() > 0;
    u = cariUtama_(ss);
    if (beku) u.sheet.setFrozenRows(u.baris); // judul kolom tetap terlihat saat digulir
  }
  // Supaya pilihan baru tidak ditolak oleh dropdown lama di kolom Status Staging
  var gaya = gayaStatus_(u);
  var pilihan = st.daftar.map(function (s) { return tulisStatus_(s, gaya); });
  var n = u.sheet.getMaxRows() - u.baris;
  if (n > 0) {
    u.sheet.getRange(u.baris + 1, u.kol.status + 1, n, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(pilihan, true).setAllowInvalid(true).build());
  }

  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('KODE_TIM')) p.setProperty('KODE_TIM', acak_(8));
  if (!p.getProperty('PIN_ADMIN')) p.setProperty('PIN_ADMIN', acak_(10));
  buangSimpanan_();
  pesan_('Selesai. Tab data nasabah yang dipakai: "' + u.sheet.getName() + '".\n\n' + teksKode_());
}

/** Opsional. Mengisi PIN 6 angka untuk marketing yang belum punya; PIN lama tidak berubah. */
function buatPinMarketing() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(TAB.marketing);
  var punya = daftarPin_(ss), n = 0;
  sh.getRange(1, 1, 1, 2).setValues([['Nama Marketing', 'PIN']]).setFontWeight('bold').setBackground('#0f4c3a').setFontColor('#ffffff');
  daftarMarketing_(ss, barisNasabah_(utama_(ss))).forEach(function (m) {
    if (punya[norm_(m)]) return;
    var nama = tabel_(ss, TAB.marketing, 1).map(function (r) { return norm_(r[0]); }), i = nama.indexOf(norm_(m));
    var baris = i >= 0 ? i + 2 : nama.length + 2;
    sh.getRange(baris, 1, 1, 2).setValues([[aman_(m), String(100000 + parseInt(acak_(8), 16) % 900000)]]);
    n++;
  });
  buangSimpanan_();
  pesan_(n + ' PIN baru dibuat. Lihat di tab "' + TAB.marketing + '", lalu kirim ke tiap marketing secara pribadi.\n\nUntuk mematikan PIN seseorang, kosongkan selnya.');
}

function lihatKode() { pesan_(teksKode_()); }
function gantiKodeTim() { ganti_('KODE_TIM', 'Kode tim baru (minimal 6 karakter):'); }
function gantiPinAdmin() { ganti_('PIN_ADMIN', 'PIN admin baru (minimal 6 karakter):'); }

function ganti_(kunci, tanya) {
  var ui = SpreadsheetApp.getUi(), r = ui.prompt(tanya, ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var v = r.getResponseText().trim(), p = PropertiesService.getScriptProperties();
  if (v.length < 6) return ui.alert('Minimal 6 karakter. Tidak ada yang diubah.');
  if (v === p.getProperty(kunci === 'KODE_TIM' ? 'PIN_ADMIN' : 'KODE_TIM')) return ui.alert('Kode tim dan PIN admin harus berbeda. Tidak ada yang diubah.');
  p.setProperty(kunci, v);
  ui.alert('Tersimpan.');
}
function teksKode_() {
  var p = PropertiesService.getScriptProperties();
  return 'Kode tim (untuk marketing yang belum punya PIN): ' + p.getProperty('KODE_TIM') + '\nPIN admin (hanya untuk Anda): ' + p.getProperty('PIN_ADMIN');
}
function pesan_(t) { try { SpreadsheetApp.getUi().alert(t); } catch (e) { console.log(t); } }
function acak_(n) { return Utilities.getUuid().replace(/-/g, '').slice(0, n); }

/* ================= API UNTUK WEB ================= */

function doGet() { return json_({ ok: true, versi: VERSI, pesan: 'Penghubung aktif. Buka alamat web untuk memakai aplikasi.' }); }

function doPost(e) {
  try {
    var q = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActive();
    // Satu-satunya permintaan tanpa kode: nama marketing untuk layar masuk
    if (q.aksi === 'nama') return json_({ ok: true, versi: VERSI, marketing: dataCepat_(ss).marketing });

    var pin = daftarPin_(ss), akses = akses_(q, pin);
    if (akses.pesan) return json_({ ok: false, kodeSalah: true, pesan: akses.pesan });
    var peran = akses.peran, siapa = akses.siapa;
    if (q.aksi === 'data') { /* hanya membaca */ }
    else if (q.aksi === 'update') {
      if (peran === 'tim') { // marketing hanya bisa mengisi nasabahnya sendiri
        q.marketing = siapa;
      }
      kunci_(function () { simpanUpdate_(ss, q); });
    }
    else if (q.aksi === 'nasabah') {
      if (peran !== 'admin') throw new Error('Hanya admin yang bisa mengubah data nasabah.');
      kunci_(function () { simpanNasabah_(ss, q); });
    } else throw new Error('Permintaan tidak dikenal.');

    var d = dataCepat_(ss);
    if (siapa) {
      siapa = d.marketing.filter(function (m) { return norm_(m) === norm_(siapa); })[0];
      if (!siapa) return json_({ ok: false, namaSalah: true, pesan: 'Nama itu sudah tidak terdaftar. Pilih nama lagi.' });
    }
    d.ok = true; d.peran = peran; d.sebagai = siapa; d.sekarang = jamWib_(0);
    if (peran === 'tim') { // data nasabah marketing lain tidak pernah dikirim ke perangkat
      d.marketing = [siapa];
      d.nasabah = d.nasabah.filter(function (n) { return norm_(n.marketing) === norm_(siapa); });
      var milik = {};
      d.nasabah.forEach(function (n) { milik[n.id] = 1; });
      d.riwayat = d.riwayat.filter(function (x) { return milik[x.id]; });
      d.kolomAdmin = [];
    }
    if (peran === 'admin') d.kodeTim = PropertiesService.getScriptProperties().getProperty('KODE_TIM');
    return json_(d);
  } catch (err) {
    return json_({ ok: false, pesan: err.message || String(err) });
  }
}

/* Salinan sementara (CacheService, hanya bisa dibaca skrip ini). Kuncinya memakai nomor versi,
   jadi hasil baca yang terlanjur basi tidak pernah menimpa data yang lebih baru. */
function dataCepat_(ss) {
  var c = CacheService.getScriptCache(), k = 'd' + (c.get('v') || '0') + '_', n = Number(c.get(k + 'n'));
  if (n) {
    var kunci = []; for (var i = 0; i < n; i++) kunci.push(k + i);
    var ada = c.getAll(kunci);
    if (kunci.every(function (x) { return ada[x]; })) return JSON.parse(kunci.map(function (x) { return ada[x]; }).join(''));
  }
  var d = data_(ss);
  try {
    var t = JSON.stringify(d), isi = {}, j = 0;
    for (; j * 30000 < t.length; j++) isi[k + j] = t.substr(j * 30000, 30000);
    c.putAll(isi, SIMPANAN_DETIK); c.put(k + 'n', String(j), SIMPANAN_DETIK - 5);
  } catch (e) { console.log(e); }
  return d;
}
function buangSimpanan_() { CacheService.getScriptCache().put('v', acak_(8), 21600); }
/** Perubahan yang diketik langsung di spreadsheet juga segera terlihat di web. */
function onEdit() { try { buangSimpanan_(); } catch (e) { console.log(e); } }

/**
 * Admin: PIN admin. Marketing: nama + kodenya sendiri (kolom PIN di tab Daftar Marketing),
 * atau kode tim selama nama itu belum punya PIN. 10 kali salah = terkunci 15 menit.
 */
function akses_(q, pin) {
  var p = PropertiesService.getScriptProperties(), k = String(q.kode || '').trim(), siapa = String(q.sebagai || '').trim();
  var c = CacheService.getScriptCache(), kunci = 'gagal_' + (siapa ? norm_(siapa).slice(0, 60) : 'admin'), gagal = Number(c.get(kunci)) || 0;
  if (gagal >= 10) return { pesan: 'Terlalu banyak salah kode. Coba lagi 15 menit lagi.' };
  if (k) {
    if (!siapa && k === p.getProperty('PIN_ADMIN')) return { peran: 'admin', siapa: '' };
    if (siapa && k === (pin[norm_(siapa)] || p.getProperty('KODE_TIM'))) return { peran: 'tim', siapa: siapa };
    c.put(kunci, String(gagal + 1), 900);
    Utilities.sleep(1000);
  }
  if (!siapa) return { pesan: 'Kode admin salah.' };
  return { pesan: pin[norm_(siapa)] && k === p.getProperty('KODE_TIM') ? 'Nama ini sudah punya kode sendiri. Pakai kode pribadi, bukan kode tim.' : 'Kode salah untuk nama ini.' };
}
function kunci_(f) {
  var l = LockService.getScriptLock();
  if (!l.tryLock(20000)) throw new Error('Sedang ramai, coba kirim lagi.');
  try { f(); SpreadsheetApp.flush(); } finally { buangSimpanan_(); l.releaseLock(); }
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function data_(ss) {
  var u = utama_(ss);
  if (barisNasabah_(u).some(function (b) { return !b.id; })) {
    kunci_(function () { isiId_(u); });
    u = utama_(ss);
  }
  var tz = zonaSheet_(ss), st = staging_(ss), master = master_(ss), ceklis = bacaCeklis_(ss, master), info = infoCalon_(ss);
  var nasabah = barisNasabah_(u).map(function (b) {
    var s = bacaStatus_(b.tampil[u.kol.status], st.daftar), detail = [], hp = u.kol.hp === undefined ? '' : b.tampil[u.kol.hp];
    u.header.forEach(function (h, i) {
      if (h && ['id', 'status', 'update', 'kondisi', 'rencana'].every(function (k) { return u.kol[k] !== i; })) detail.push([h, b.tampil[i]]);
    });
    return {
      info: info[hp_(hp)] || [], id: b.id, nama: b.nama, marketing: b.marketing, status: s ? s.kode : '',
      update: waktuTeks_(b.nilai[u.kol.update], tz), kondisi: b.tampil[u.kol.kondisi], rencana: b.tampil[u.kol.rencana], hp: hp, detail: detail, berkas: ceklis[b.id] || []
    };
  });
  var riwayat = riwayat_(ss, tz), sekarang = jamWib_(0);
  return {
    ringkasan: ringkasan_(nasabah, riwayat, st.daftar, master, sekarang),
    sekarang: sekarang,
    hariTanpaKabar: HARI_TANPA_KABAR,
    marketing: daftarMarketing_(ss, nasabah), staging: st.daftar, master: master, nasabah: nasabah,
    kolomAdmin: kolomAdmin_(u), riwayat: riwayat, faq: tabel_(ss, TAB.faq, 3).map(function (r) { return { kategori: r[0], tanya: r[1], jawab: r[2] }; }).filter(function (f) { return f.tanya; })
  };
}

/** Isi dashboard: hanya jumlah, tanpa nama nasabah maupun marketing. */
function ringkasan_(nasabah, riwayat, staging, master, sekarang) {
  var peta = {}, wajib = master.filter(function (m) { return m.wajib; }), hari = function (t) { return Date.parse(t.slice(0, 10) + 'T00:00Z') / 864e5; };
  staging.forEach(function (s) { peta[s.kode] = s; });
  var hitung = function (f) { return nasabah.filter(f).length; }, st = function (n) { return peta[n.status] || {}; };
  var proses = nasabah.filter(function (n) { return st(n).berkas && !st(n).approval; });
  var kurang = wajib.map(function (m) { return [m.nama, proses.filter(function (n) { return n.berkas.indexOf(m.nama) < 0; }).length]; });
  return {
    total: nasabah.length,
    hariIni: hitung(function (n) { return n.update.slice(0, 10) === sekarang.slice(0, 10); }),
    approval: hitung(function (n) { return st(n).approval; }),
    tindak: hitung(function (n) { return st(n).diam || (n.update && !st(n).approval && !st(n).gagal && hari(sekarang) - hari(n.update) >= HARI_TANPA_KABAR); }),
    staging: staging.map(function (s) { return [s.kode, s.nama, hitung(function (n) { return n.status === s.kode; })]; })
      .concat([['kosong', 'Belum diisi', hitung(function (n) { return !n.status; })]]),
    berkas: { jumlah: proses.length, lengkap: proses.filter(function (n) { return wajib.every(function (m) { return n.berkas.indexOf(m.nama) >= 0; }); }).length,
      kurang: kurang.filter(function (k) { return k[1]; }).sort(function (a, b) { return b[1] - a[1]; }) },
    aktivitas: riwayat.slice(0, 8).map(function (x) { return { waktu: x.waktu, status: x.status }; })
  };
}

/* ================= SIMPAN ================= */

function simpanUpdate_(ss, q) {
  var u = utama_(ss), tz = zonaSheet_(ss);
  var b = barisNasabah_(u).filter(function (x) { return x.id === q.id; })[0];
  if (!q.id || !b) throw new Error('Nasabah tidak ditemukan. Muat ulang halaman.');
  if (norm_(b.marketing) !== norm_(q.marketing)) throw new Error('Nasabah ini bukan milik ' + q.marketing + '. Muat ulang halaman.');
  var st = staging_(ss), s = st.daftar.filter(function (x) { return String(x.kode) === String(q.status); })[0];
  if (!s) throw new Error('Pilih status staging.');
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(q.waktu || '')) throw new Error('Tanggal dan jam belum benar.');
  if (q.waktu > jamWib_(10)) throw new Error('Tanggal dan jam tidak boleh di masa depan.');
  // Jam ditulis apa adanya (WIB) walaupun zona waktu spreadsheet berbeda
  var waktu = Utilities.parseDate(q.waktu, tz, "yyyy-MM-dd'T'HH:mm"), dicatat = Utilities.parseDate(jamWib_(0), tz, "yyyy-MM-dd'T'HH:mm");
  var kondisi = String(q.kondisi || '').trim().slice(0, 1000), rencana = String(q.rencana || '').trim().slice(0, 1000);

  var lengkap = '';
  if (s.berkas && Array.isArray(q.berkas)) lengkap = simpanCeklis_(ss, b, q.berkas, waktu);

  // Isian terakhir dari marketing selalu dipakai. Kotak yang dikosongkan tidak menghapus isi sebelumnya.
  u.sheet.getRange(b.baris, u.kol.status + 1).setValue(tulisStatus_(s, gayaStatus_(u)));
  u.sheet.getRange(b.baris, u.kol.update + 1).setValue(waktu).setNumberFormat(FORMAT_WAKTU);
  if (kondisi) u.sheet.getRange(b.baris, u.kol.kondisi + 1).setValue(aman_(kondisi));
  if (rencana) u.sheet.getRange(b.baris, u.kol.rencana + 1).setValue(aman_(rencana));

  // Tab Riwayat Update: satu baris per nasabah, diisi di baris yang sudah ada. Baris baru hanya untuk ID yang belum tercatat.
  var r = ss.getSheetByName(TAB.riwayat), n = r.getLastRow() - 1;
  var ada = n < 1 ? -1 : r.getRange(2, 4, n, 1).getDisplayValues().findIndex(function (x) { return x[0].trim() === b.id; });
  var baris = ada < 0 ? r.getLastRow() + 1 : ada + 2;
  if (baris > r.getMaxRows()) r.insertRowAfter(r.getMaxRows());
  var lama = r.getRange(baris, 7, 1, 3).getDisplayValues()[0];
  r.getRange(baris, 1, 1, 9).setValues([[waktu, dicatat, aman_(b.marketing), b.id, aman_(b.nama), s.nama, aman_(kondisi || lama[0]), aman_(rencana || lama[1]), lengkap || lama[2]]]);
  r.getRange(baris, 1, 1, 2).setNumberFormat(FORMAT_WAKTU);
}

function simpanCeklis_(ss, b, dipilih, waktu) {
  var sh = ss.getSheetByName(TAB.ceklis), master = master_(ss);
  var header = sh.getRange(1, 1, 1, sh.getLastColumn()).getDisplayValues()[0];
  master.forEach(function (m) {
    if (header.indexOf(m.nama) < 0) {
      header.push(m.nama);
      if (header.length > sh.getMaxColumns()) sh.insertColumnAfter(sh.getMaxColumns());
      sh.getRange(1, header.length).setValue(m.nama).setFontWeight('bold').setWrap(true);
    }
  });
  var ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getDisplayValues().map(function (r) { return r[0]; }) : [];
  var i = ids.indexOf(b.id), baris = i >= 0 ? i + 2 : sh.getLastRow() + 1;
  if (baris > sh.getMaxRows()) sh.insertRowAfter(sh.getMaxRows());
  var wajib = master.filter(function (m) { return m.wajib; });
  var ada = wajib.filter(function (m) { return dipilih.indexOf(m.nama) >= 0; }).length;
  var teks = ada + ' dari ' + wajib.length;
  sh.getRange(baris, 1, 1, 5).setValues([[b.id, aman_(b.nama), aman_(b.marketing), teks, waktu]]);
  sh.getRange(baris, 5).setNumberFormat(FORMAT_WAKTU);
  if (header.length > 5) { // satu kali tulis untuk semua kotak centang
    var rg = sh.getRange(baris, 6, 1, header.length - 5), lama = rg.getValues()[0], nama = master.map(function (m) { return m.nama; });
    rg.insertCheckboxes().setValues([header.slice(5).map(function (h, i) { return nama.indexOf(h) >= 0 ? dipilih.indexOf(h) >= 0 : lama[i] === true; })]);
  }
  return teks;
}

function simpanNasabah_(ss, q) {
  var u = utama_(ss), isi = q.isi || {}, hNama = u.header[u.kol.nama], hMkt = u.header[u.kol.marketing];
  if (!String(isi[hNama] || '').trim()) throw new Error('Nama nasabah wajib diisi.');
  if (!String(isi[hMkt] || '').trim()) throw new Error('Marketing wajib dipilih.');
  var semua = barisNasabah_(u), lama = null, baris;
  if (q.id) {
    lama = semua.filter(function (x) { return x.id === q.id; })[0];
    if (!lama) throw new Error('Nasabah tidak ditemukan. Muat ulang halaman.');
    baris = lama.baris;
  } else {
    if (semua.some(function (x) { return norm_(x.nama) === norm_(isi[hNama]) && norm_(x.marketing) === norm_(isi[hMkt]); }))
      throw new Error('Nasabah dengan nama itu sudah terdaftar untuk marketing yang sama.');
    baris = semua.length ? semua[semua.length - 1].baris + 1 : u.baris + 1;
    if (baris > u.sheet.getMaxRows()) u.sheet.insertRowAfter(u.sheet.getMaxRows());
  }
  var rumus = u.sheet.getRange(baris, 1, 1, u.header.length).getFormulas()[0];
  kolomAdmin_(u).forEach(function (h) {
    var i = u.header.indexOf(h), v = isi[h];
    if (v === undefined || rumus[i]) return;
    v = String(v).trim();
    if (lama ? lama.tampil[i] === v : v === '') return; // tulis yang berubah saja
    u.sheet.getRange(baris, i + 1).setValue(aman_(v));
  });
  if (!lama) {
    u.header.forEach(function (h, i) { // kolom nomor urut
      if (/^(no|nomor)$/.test(norm_(h)) && !rumus[i] && u.sheet.getRange(baris, i + 1).getDisplayValue() === '')
        u.sheet.getRange(baris, i + 1).setValue(semua.reduce(function (m, x) { return Math.max(m, Number(x.tampil[i]) || 0); }, 0) + 1);
    });
    SpreadsheetApp.flush();
    isiId_(utama_(ss));
  }
}

/* ================= BACA ================= */

function cariUtama_(ss) {
  var milikApp = Object.keys(TAB).map(function (k) { return TAB[k]; }), terbaik = null;
  ss.getSheets().forEach(function (sh) {
    var nm = sh.getName();
    if (NAMA_TAB_NASABAH ? nm !== NAMA_TAB_NASABAH : milikApp.indexOf(nm) >= 0) return;
    if (!sh.getLastRow() || !sh.getLastColumn()) return;
    var atas = sh.getRange(1, 1, Math.min(60, sh.getLastRow()), sh.getLastColumn()).getDisplayValues();
    for (var r = 0; r < atas.length; r++) {
      var kol = petakan_(atas[r]);
      if (kol.nama === undefined || kol.marketing === undefined) continue;
      var skor = Object.keys(kol).length;
      if (!terbaik || skor > terbaik.skor) {
        var h = atas[r].map(function (x) { return x.trim(); });
        while (h.length && !h[h.length - 1]) h.pop();
        terbaik = { sheet: sh, baris: r + 1, header: h, kol: kol, skor: skor };
      }
      break;
    }
  });
  return terbaik;
}
function utama_(ss) {
  var u = cariUtama_(ss);
  if (!u || Object.keys(KOLOM_BARU).some(function (k) { return u.kol[k] === undefined; }))
    throw new Error('Spreadsheet belum disiapkan. Admin: buka menu Pantau KPR > 1. Siapkan spreadsheet.');
  return u;
}
function petakan_(header) {
  var h = header.map(norm_), kol = {}, dipakai = {};
  Object.keys(KOLOM).forEach(function (k) {
    KOLOM[k].some(function (re) {
      for (var i = 0; i < h.length; i++) if (!dipakai[i] && re.test(h[i])) { kol[k] = i; dipakai[i] = 1; return true; }
      return false;
    });
  });
  return kol;
}
function barisNasabah_(u) {
  var n = u.sheet.getLastRow() - u.baris;
  if (n < 1) return [];
  var rg = u.sheet.getRange(u.baris + 1, 1, n, u.header.length), t = rg.getDisplayValues(), v = rg.getValues(), hasil = [], sudah = {};
  for (var i = 0; i < n; i++) {
    var nama = t[i][u.kol.nama].trim();
    if (!nama) continue;
    var id = u.kol.id === undefined ? '' : t[i][u.kol.id].trim();
    if (sudah[id]) id = ''; // baris hasil salin-tempel mendapat ID baru
    sudah[id] = !!id;
    hasil.push({ baris: u.baris + 1 + i, id: id, nama: nama, marketing: t[i][u.kol.marketing].trim(), tampil: t[i], nilai: v[i] });
  }
  return hasil;
}
function isiId_(u) {
  var semua = barisNasabah_(u);
  var maks = semua.reduce(function (m, b) { var x = /^N(\d+)$/.exec(b.id); return x ? Math.max(m, Number(x[1])) : m; }, 0);
  // ID yang pernah dipakai di riwayat tidak dipakai ulang
  tabel_(u.sheet.getParent(), TAB.riwayat, 4).forEach(function (r) { var x = /^N(\d+)$/.exec(r[3]); if (x) maks = Math.max(maks, Number(x[1])); });
  semua.forEach(function (b) {
    if (!b.id) u.sheet.getRange(b.baris, u.kol.id + 1).setValue('N' + ('000' + (++maks)).slice(-Math.max(4, String(maks).length)));
  });
  SpreadsheetApp.flush();
}
function kolomAdmin_(u) {
  return u.header.filter(function (h, i) {
    return h && !/^(no|nomor)$/.test(norm_(h)) && ['id', 'status', 'update', 'kondisi', 'rencana'].every(function (k) { return u.kol[k] !== i; });
  });
}

/** Membaca tabel "Kode | Kategori Status Staging" milik Anda, di tab mana pun. */
function staging_(ss) {
  var h = { daftar: [], sheet: null }, utama = ss.getSheetByName(NAMA_TAB_NASABAH);
  // Tab utama diperiksa dulu; tab lain hanya dibaca jika tabelnya tidak ada di sana
  var periksa = function (daftar) { return daftar.some(function (sh) {
    if (!sh.getLastRow() || sh.getLastColumn() < 2) return false;
    var v = sh.getDataRange().getDisplayValues();
    for (var r = 0; r < v.length; r++) for (var c = 0; c + 1 < v[r].length; c++) {
      if (norm_(v[r][c]) !== 'kode' || !/kategori.*stag|^status staging$/.test(norm_(v[r][c + 1]))) continue;
      for (var i = r + 1; i < v.length && /^\d+$/.test(v[i][c].trim()) && v[i][c + 1].trim(); i++) h.daftar.push({ kode: v[i][c].trim(), nama: v[i][c + 1].trim(), ket: (v[i][c + 2] || '').trim() });
      h.sheet = sh; h.kolom = c + 1; h.barisBaru = r + 2 + h.daftar.length;
      return true;
    }
    return false;
  }); };
  if (!(utama && periksa([utama]))) periksa(ss.getSheets());
  if (!h.daftar.length) { h.sheet = null; h.daftar = STAGING_BAWAAN.map(function (n, i) { return { kode: String(i + 1), nama: n, ket: '' }; }); }
  h.baru = !h.daftar.some(function (s) { return /respon/i.test(s.nama); });
  if (h.baru) h.daftar.push({ kode: String(h.daftar.reduce(function (m, s) { return Math.max(m, Number(s.kode) || 0); }, 0) + 1), nama: STAGING_DIAM, ket: 'Nasabah tidak membalas chat atau telepon selama 2 minggu atau lebih.' });
  var mulai = -1;
  h.daftar.forEach(function (s, i) {
    s.diam = /respon/i.test(s.nama);
    if (mulai < 0 && /berkas/i.test(s.nama)) mulai = i;
    s.gagal = /tidak (bisa|dapat|memungkinkan|memenuhi)|gagal|batal/i.test(s.nama); // berhenti: tidak ditagih berkas atau tindak lanjut
    s.berkas = mulai >= 0 && !s.diam && !s.gagal; // tahap pemberkasan dan sesudahnya
    s.approval = /approv|disetujui/i.test(s.nama);
  });
  return h;
}
/** Kolom status Anda bisa berisi "1", "1 - Masih tahap..." atau teksnya saja; gaya yang ada dipertahankan. */
function gayaStatus_(u) {
  var isi = barisNasabah_(u).map(function (b) { return b.tampil[u.kol.status].trim(); }).filter(String)[0] || '';
  if (/^\d+$/.test(isi)) return 'kode';
  var m = /^\d+(\s*[-.:)]\s*)\D/.exec(isi);
  return m ? m[1] : 'nama';
}
function tulisStatus_(s, gaya) { return gaya === 'kode' ? s.kode : gaya === 'nama' ? s.nama : s.kode + gaya + s.nama; }
function bacaStatus_(t, daftar) {
  var n = norm_(t), m = /^(\d+)(\s*[-.:)]|$)/.exec(n);
  return daftar.filter(function (s) { return norm_(s.nama) === n; })[0] || (m && daftar.filter(function (s) { return s.kode === m[1]; })[0]) || null;
}

function master_(ss) {
  return tabel_(ss, TAB.master, 4).filter(function (r) { return r[1]; }).map(function (r) {
    return { kelompok: r[0] || 'Lainnya', nama: r[1], ket: r[2], wajib: !/^(tidak|t|no|false)$/i.test(r[3]) };
  });
}
function bacaCeklis_(ss, master) {
  var sh = ss.getSheetByName(TAB.ceklis), h = {};
  if (!sh || sh.getLastRow() < 2) return h;
  var v = sh.getDataRange().getValues(), header = v[0].map(String);
  v.slice(1).forEach(function (r) {
    h[String(r[0])] = master.filter(function (m) { var i = header.indexOf(m.nama); return i >= 0 && r[i] === true; }).map(function (m) { return m.nama; });
  });
  return h;
}
function daftarMarketing_(ss, nasabah) {
  var h = [], ada = {};
  tabel_(ss, TAB.marketing, 1).map(function (r) { return r[0]; }).concat(nasabah.map(function (n) { return n.marketing; })).forEach(function (m) {
    if (m && !ada[norm_(m)]) { ada[norm_(m)] = 1; h.push(m); }
  });
  return h.sort(function (a, b) { return a.localeCompare(b); });
}
function daftarPin_(ss) {
  var h = {};
  tabel_(ss, TAB.marketing, 2).forEach(function (r) { if (r[0] && r[1]) h[norm_(r[0])] = r[1]; });
  return h;
}
function riwayat_(ss, tz) {
  var sh = ss.getSheetByName(TAB.riwayat);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 9).getValues().map(function (r) {
    return { waktu: waktuTeks_(r[0], tz), marketing: String(r[2]), id: String(r[3]).trim(), nama: String(r[4]), status: String(r[5]).trim(), kondisi: String(r[6]), rencana: String(r[7]) };
  }).filter(function (x) { return x.status; }) // baris yang belum diisi marketing tidak dihitung sebagai update
    .sort(function (a, b) { return a.waktu < b.waktu ? 1 : a.waktu > b.waktu ? -1 : 0; }).slice(0, 500);
}
function tabel_(ss, nama, lebar) {
  var sh = ss.getSheetByName(nama);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, lebar).getDisplayValues().map(function (r) { return r.map(function (x) { return x.trim(); }); });
}
function buatTab_(ss, nama, header, isi) {
  if (ss.getSheetByName(nama)) return;
  var sh = ss.insertSheet(nama, ss.getSheets().length), semua = [header].concat(isi || []);
  sh.getRange(1, 1, semua.length, header.length).setValues(semua);
  sh.getRange(1, 1, 1, header.length).setFontWeight('bold').setBackground('#0f4c3a').setFontColor('#ffffff');
  sh.setFrozenRows(1);
}

/** Kebutuhan nasabah dari tab Daftar Calon Nasabah, dikunci dengan nomor HP. */
function infoCalon_(ss) {
  var sh = ss.getSheetByName(NAMA_TAB_CALON), hasil = {};
  if (!sh || sh.getLastRow() < 2) return hasil;
  var v = sh.getDataRange().getDisplayValues(), h = v[0].map(norm_);
  var kontak = h.findIndex(function (x) { return /^kontak/.test(x); });
  var ambil = [[/^ringkasan kebutuhan/, 'Kebutuhan & data KPR'], [/^asal masuk/, 'Asal masuk'], [/^tanggal masuk/, 'Tanggal masuk']].map(function (a) {
    return [h.findIndex(function (x) { return a[0].test(x); }), a[1]];
  }).filter(function (a) { return a[0] >= 0; });
  if (kontak < 0) return hasil;
  v.slice(1).forEach(function (r) {
    var k = hp_(r[kontak].split('/').pop());
    if (k && !hasil[k]) hasil[k] = ambil.map(function (a) { return [a[1], r[a[0]]]; }).filter(function (x) { return x[1]; });
  });
  return hasil;
}
function hp_(t) { var d = String(t || '').replace(/\D/g, '').replace(/^(62|0)/, ''); return d.length >= 8 ? d : ''; }
/** Google bisa mengembalikan kosong untuk zona waktu spreadsheet; tanpa pengganti, semua pembacaan tanggal gagal. */
function zonaSheet_(ss) { return ss.getSpreadsheetTimeZone() || 'Etc/GMT'; }
function jamWib_(menit) { return Utilities.formatDate(new Date(Date.now() + menit * 60000), ZONA, "yyyy-MM-dd'T'HH:mm"); }
function norm_(t) { return String(t || '').toLowerCase().replace(/[\s_*]+/g, ' ').trim(); }
function waktuTeks_(v, tz) { return v instanceof Date ? Utilities.formatDate(v, tz, "yyyy-MM-dd'T'HH:mm") : ''; }
/** Teks dari web tidak boleh menjadi rumus, dan nomor HP tidak boleh kehilangan angka 0 di depan. */
function aman_(t) { t = String(t); return /^[=+\-@']/.test(t) || /^0\d/.test(t) || /^\d{12,}$/.test(t) ? "'" + t : t; }
