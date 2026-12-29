const assert = require('assert'), buat = require('./mock');
const { ss, g, props, post } = buat(buat.contoh()); const M = ss.getSheetByName('Isian Staging Marketing'); M.frozen = 12;
const wib = m => new Date(Date.now() + 7 * 36e5 + (m || 0) * 6e4).toISOString().slice(0, 16);
assert.match(post({ aksi: 'data', kode: '' }).pesan, /salah/);
g.siapkan(); g.siapkan(); // dijalankan dua kali tidak menggandakan apa pun
assert.equal(M.c.filter(r => /merespon/.test((r || [])[1])).length, 1);
assert.equal(M.c[10][1], 'Tidak merespon selama 2 minggu'); assert.equal(M.frozen, 13);
assert.deepEqual([...M.c[12]], ['Marketing', 'Nama Nasabah yang dipegang', 'Nomor HP Nasabah', 'Status Staging', 'Update Kondisi dengan Nasabah', 'Rencana Tindak Lanjut oleh Marketing', 'ID Nasabah', 'Update Terakhir']);
assert.equal(M.valid[4].r, 14); assert.equal(M.valid[4].v.length, 6);
const tim = props.KODE_TIM, admin = props.PIN_ADMIN;
let d = post({ aksi: 'data', kode: admin });
assert(d.ok, d.pesan); assert.equal(d.nasabah.length, 3); assert.equal(d.staging.length, 6); 
assert.deepEqual(d.marketing, ['Ani', 'Bayu']); assert.equal(d.nasabah[0].info[0][1], 'Takeover dari bank X'); assert.equal(d.nasabah[0].id, 'N0001');
assert.deepEqual(d.staging.filter(s => s.berkas).map(s => s.kode), ['4', '5']);
// update dengan ceklis, jam WIB di spreadsheet GMT
const w = wib(-5);
d = post({ aksi: 'update', kode: admin, id: 'N0001', marketing: 'Ani', waktu: w, status: '4', berkas: ['KK terbaru', 'Sertifikat SHM'], kondisi: '=HYPERLINK("x")', rencana: 'telepon' });
assert(d.ok, d.pesan); assert.deepEqual([d.nasabah[0].status, d.nasabah[0].update, d.nasabah[0].berkas.length, d.riwayat[0].waktu], ['4', w, 2, w]);
assert.equal(M.c[13][3], 'Sudah pemberkasan'); assert.equal(ss.getSheetByName('Checklist Berkas').c[1][3], '2 dari 12');
// isian berikutnya mengganti baris yang sama, termasuk tanggalnya; kotak kosong tidak menghapus
const Rw = ss.getSheetByName('Riwayat Update'); assert.equal(Rw.getLastRow(), 2);
d = post({ aksi: 'update', kode: admin, id: 'N0001', marketing: 'Ani', waktu: '2026-01-01T08:00', status: '1' });
assert(d.ok); assert.equal(d.nasabah[0].status, '1'); assert.equal(d.nasabah[0].update, '2026-01-01T08:00'); assert.equal(d.riwayat.length, 1); assert.equal(Rw.getLastRow(), 2); assert.equal(d.riwayat[0].waktu, '2026-01-01T08:00'); assert.equal(d.riwayat[0].rencana, 'telepon');
d = post({ aksi: 'update', kode: admin, id: 'N0001', marketing: 'Ani', waktu: wib(), status: '5', berkas: [] });
assert.equal(d.nasabah[0].rencana, 'telepon'); assert.equal(d.nasabah[0].berkas.length, 0); assert.equal(ss.getSheetByName('Checklist Berkas').getLastRow(), 2);
// penolakan
assert.match(post({ aksi: 'update', kode: admin, id: 'N0001', marketing: 'Bayu', waktu: w, status: '1' }).pesan, /bukan milik/);
assert.match(post({ aksi: 'update', kode: admin, id: 'N0001', marketing: 'Ani', waktu: wib(60), status: '1' }).pesan, /masa depan/);
const isi = { Marketing: 'Bayu', 'Nama Nasabah yang dipegang': 'Uji Empat', 'Nomor HP Nasabah': '081200000004' };
assert.match(post({ aksi: 'nasabah', kode: tim, sebagai: 'Ani', isi }).pesan, /Hanya admin/);
// admin
d = post({ aksi: 'nasabah', kode: admin, isi }); assert(d.ok, d.pesan); assert.equal(d.nasabah.length, 4); assert.equal(d.nasabah[3].id, 'N0004'); assert.equal(d.nasabah[3].hp, '081200000004'); assert.equal(d.kodeTim, tim);
assert.match(post({ aksi: 'nasabah', kode: admin, isi }).pesan, /sudah terdaftar/);
d = post({ aksi: 'nasabah', kode: admin, id: 'N0004', isi: { ...isi, Marketing: 'Citra' } }); assert.equal(d.nasabah[3].marketing, 'Citra'); assert(d.marketing.includes('Citra'));
// baris yang ditambah langsung di spreadsheet (termasuk salinan ID) ikut terbaca
M.c.push(['Ani', 'Uji Lima', '', '2', '', '', 'N0001']); g.onEdit();
d = post({ aksi: 'data', kode: admin }); assert.equal(d.nasabah[4].id, 'N0005'); assert.equal(d.nasabah[4].status, '2');
// marketing: tidak ada data nasabah maupun nama marketing lain yang ikut terkirim
const rahasia = /Uji|08120|\+62|"kodeTim"|N000\d/;
const nm = post({ aksi: 'nama' }); assert.deepEqual(Object.keys(nm).sort(), ['marketing', 'ok', 'versi']); assert.deepEqual(nm.marketing, ['Ani', 'Bayu', 'Citra']);
assert(post({ aksi: 'data', kode: tim }).kodeSalah); assert(post({ aksi: 'data', kode: admin, sebagai: 'Ani' }).kodeSalah);
let ani = post({ aksi: 'data', kode: tim, sebagai: 'ani' }); assert.equal(ani.sebagai, 'Ani'); assert.equal(ani.nasabah.length, 3); assert.equal(ani.ringkasan.total, 5); assert(!/Ani|Bayu|Citra/.test(JSON.stringify(ani.ringkasan))); assert(!/Bayu|Citra|kodeTim/.test(JSON.stringify(ani)));
assert(!/Uji Tiga|Uji Empat/.test(JSON.stringify(ani))); assert(ani.riwayat.length && ani.riwayat.every(x => x.marketing === 'Ani'));
assert(post({ aksi: 'data', kode: tim, sebagai: 'Orang Lain' }).namaSalah);
assert.match(post({ aksi: 'update', kode: tim, id: 'N0001', marketing: 'Ani', waktu: w, status: '1' }).pesan, /Kode/);
assert.match(post({ aksi: 'update', kode: tim, sebagai: 'Bayu', marketing: 'Ani', id: 'N0001', waktu: w, status: '1' }).pesan, /bukan milik/);
assert(post({ aksi: 'update', kode: tim, sebagai: 'Ani', id: 'N0002', waktu: w, status: '1' }).ok);
// salinan sementara
const baca = f => { const n = buat.hitung.n; f(); return buat.hitung.n - n; };
g.onEdit(); const dingin = baca(() => post({ aksi: 'data', kode: admin })), hangat = baca(() => post({ aksi: 'data', kode: admin }));
assert(hangat <= 1, 'hangat ' + hangat); console.log('Pembacaan sheet: tanpa salinan', dingin, '| dengan salinan', hangat);
const lain = ss.getSheetByName('Rekap'); lain.getDataRange = () => { throw new Error('tab lain ikut dibaca'); }; g.onEdit(); assert(post({ aksi: 'data', kode: admin }).ok);
// PIN per marketing (opsional)
g.buatPinMarketing(); const P = ss.getSheetByName('Daftar Marketing'), pin = P.c.find(r => r[0] === 'Ani')[1]; g.buatPinMarketing();
assert.equal(P.c.filter(r => r[0] === 'Ani').length, 1); assert.equal(P.c.find(r => r[0] === 'Ani')[1], pin); assert.match(pin, /^\d{6}$/);
assert.match(post({ aksi: 'data', kode: tim, sebagai: 'Ani' }).pesan, /kode sendiri/);
assert(post({ aksi: 'update', kode: '000000', sebagai: 'Ani', id: 'N0002', waktu: w, status: '1' }).kodeSalah);
assert.equal(post({ aksi: 'data', kode: pin, sebagai: 'Ani' }).nasabah.length, 3); assert(post({ aksi: 'data', kode: pin, sebagai: 'Bayu' }).kodeSalah);
assert(!JSON.stringify(post({ aksi: 'nama' })).includes(pin));
for (let i = 0; i < 12; i++) post({ aksi: 'data', kode: 'tebak' + i, sebagai: 'Ani' }); // terkunci setelah 10 kali salah
assert.match(post({ aksi: 'data', kode: pin, sebagai: 'Ani' }).pesan, /Terlalu banyak/); assert(post({ aksi: 'data', kode: admin }).ok);
// tab riwayat yang sudah berisi daftar nasabah dengan kolom status kosong
const y = buat(buat.contoh()); y.g.siapkan(); y.post({ aksi: 'data', kode: y.props.PIN_ADMIN }); const Y = y.ss.getSheetByName('Riwayat Update');
[['Ani', 'N0001', 'Uji Satu'], ['Ani', 'N0002', 'Uji Dua'], ['Bayu', 'N0003', 'Uji Tiga']].forEach(([m, id, n]) => Y.appendRow([new Date(), new Date(), m, id, n]));
y.g.onEdit(); let yd = y.post({ aksi: 'data', kode: y.props.PIN_ADMIN }); assert.equal(yd.riwayat.length, 0); assert.equal(yd.ringkasan.aktivitas.length, 0);
yd = y.post({ aksi: 'update', kode: y.props.KODE_TIM, sebagai: 'Ani', id: 'N0002', waktu: w, status: '2', kondisi: 'ok', rencana: '' }); assert(yd.ok, yd.pesan);
assert.equal(Y.getLastRow(), 4); assert.equal(Y.c[2][5], 'Sudah simulasi'); assert.equal(Y.c[2][6], 'ok'); assert.equal(yd.riwayat[0].waktu, w); assert.equal(Y.c[1][5] || '', ''); assert.equal(Y.c[3][3], 'N0003');
// kategori "tidak bisa dilanjutkan" yang disisipkan di atas Sudah pemberkasan
const t = buat(buat.contoh()); t.g.siapkan(); const T = t.ss.getSheetByName('Isian Staging Marketing'), i4 = T.c.findIndex(r => r[0] === '4');
T.c.splice(i4, 0, ['7', 'Tidak bisa dilanjutkan', 'alasan']); t.g.siapkan(); t.post({ aksi: 'data', kode: t.props.PIN_ADMIN });
let td = t.post({ aksi: 'update', kode: t.props.PIN_ADMIN, id: 'N0001', marketing: 'Ani', waktu: '2026-01-01T08:00', status: '7', berkas: [] }); assert(td.ok, td.pesan);
assert.equal(td.staging.length, 7); assert.equal(td.nasabah[0].status, '7'); assert.equal(td.ringkasan.tindak, 0); assert.equal(td.ringkasan.berkas.jumlah, 0);
assert.deepEqual(td.staging.filter(s => s.berkas).map(s => s.kode), ['4', '5']);
// zona waktu spreadsheet kosong: simpan dan baca tanggal tetap jalan
const z = buat(buat.contoh(), null); z.g.siapkan(); const zk = z.props.KODE_TIM, zd = z.post({ aksi: 'data', kode: zk, sebagai: 'Ani' });
assert(zd.ok, zd.pesan); const zw = zd.sekarang, zu = z.post({ aksi: 'update', kode: zk, sebagai: 'Ani', id: zd.nasabah[0].id, waktu: zw, status: '1', kondisi: 'x', berkas: [] });
assert(zu.ok, zu.pesan); assert.equal(zu.nasabah[0].update, zw); assert(z.post({ aksi: 'nama' }).ok);
console.log('Semua tes backend lulus');
