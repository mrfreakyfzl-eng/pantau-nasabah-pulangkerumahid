// Menjalankan web + Code.gs (tiruan spreadsheet) di browser sungguhan. node tests/e2e.js [folder-screenshot]
const http = require('http'), fs = require('fs'), assert = require('assert'), buat = require('./mock'), { chromium } = require('playwright');
const out = process.argv[2], b = buat(buat.contoh()); b.g.siapkan();
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
let jeda = 0;
const srv = http.createServer((q, r) => {
  if (q.method === 'POST') { let t = ''; q.on('data', c => t += c).on('end', () => setTimeout(() => r.end(JSON.stringify(b.post(JSON.parse(t)))), jeda)); }
  else q.url === '/logo.svg' ? r.setHeader('content-type', 'image/svg+xml').end(fs.readFileSync(__dirname + '/../logo.svg')) : r.setHeader('content-type', 'text/html').end(html.replace(/API_URL = '.*?'/, "API_URL = '/api'"));
}).listen(0, async () => {
  const U = 'http://localhost:' + srv.address().port, br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage(), err = [];
  p.on('pageerror', x => err.push(x.message)); p.setDefaultTimeout(5000);
  const foto = async (n, pg = p) => { if (out) await pg.screenshot({ path: `${out}/${n}.png`, fullPage: true }); assert(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'melebar: ' + n); };
  try {
    const v3 = /VERSI = 3/.test(fs.readFileSync(__dirname + '/../Code.gs', 'utf8')), tim = b.props.KODE_TIM, bersih = async (pg = p) => assert(!/Uji/.test(await pg.innerText('main')), 'nama nasabah terlihat');
    const masukTim = async (pg, nama, kode) => {
      await pg.click('main >> text=Marketing');
      if (v3) { await pg.fill('#m-kode', tim); await pg.click('form button'); }
      await pg.waitForSelector('#m-nama option:has-text("' + nama + '")', { state: 'attached' }); await pg.selectOption('#m-nama', nama);
      if (await pg.locator('#m-kode').count()) await pg.fill('#m-kode', kode); await pg.click('form button');
    };
    await p.goto(U + '/'); assert.equal(await p.title(), 'Pantaudarirumah'); await p.waitForSelector('text=Masuk sebagai'); const pukul = await p.textContent('.gerbang .waktu b'); assert.match(pukul, /^\d\d\.\d\d\.\d\d WIB$/); await p.waitForTimeout(1200); assert.notEqual(await p.textContent('.gerbang .waktu b'), pukul); await bersih(p); await foto('0-awal');
    await p.click('main >> text=Admin'); await p.fill('#m-kode', 'salah'); await foto('1-admin'); await p.click('form button'); await p.waitForSelector('text=salah.'); await p.click('text=Kembali');
    if (!v3) { await masukTim(p, 'Ani', 'ngawur'); await p.waitForSelector('text=Kode salah untuk nama ini'); assert.equal(await p.inputValue('#m-nama'), 'Ani'); await foto('1-marketing'); await p.click('text=Kembali'); }
    await masukTim(p, 'Ani', tim); await p.waitForSelector('text=Halo, Ani');
    assert(!(await p.content()).includes('Uji Tiga')); assert.equal(await p.locator('nav >> text=Admin').count(), 0);
    // tugas hari ini dan pesan WhatsApp
    assert.match(await p.innerText('#tugas'), /2 nasabah perlu dihubungi/); await p.click('#tugas li:has-text("Uji Satu") >> text=Kirim WA');
    const pesan = async () => { const u = new URL(await p.getAttribute('#wa-kirim', 'href')); assert.equal(u.origin + u.pathname, 'https://wa.me/6281200000001'); return u.searchParams.get('text'); };
    assert.match(await pesan(), /Bapak\/Ibu Uji Satu\.\nSaya Ani dari/); assert.equal(await p.locator('text=Ucapan approval').count(), 0); await p.click('#wa >> text=Tagih berkas'); assert.match(await pesan(), /- KK terbaru/);
    await p.fill('#wa-isi', 'halo & apa kabar?'); assert.equal(await pesan(), 'halo & apa kabar?'); await p.click('#wa >> text=Tanya kabar'); await p.waitForTimeout(400); if (out) await p.screenshot({ path: out + '/9-wa.png' }); await p.click('#wa >> text=Tutup');
    assert.deepEqual(await p.evaluate(() => ['0812-3456-7890', '+62 812 3456 7890', '81234567890', '0812 3456 7890 / 0813', '@akun', ''].map(noWa)), ['6281234567890', '6281234567890', '6281234567890', '6281234567890', '', '']);
    assert.deepEqual(await p.evaluate(() => { const t = (h, x) => tugas({ status: '1', berkas: [], update: new Date(Date.parse(D.sekarang.slice(0, 10)) - h * 864e5).toISOString().slice(0, 16), ...x }); return [t(0), t(3), t(20)?.[1], t(3, { status: '4' })?.[1], t(30, { status: '5' }), t(3, { status: '4', berkas: D.master.map(m => m.nama) })]; }), [null, null, '20 hari tanpa kabar', 'Kurang 12 berkas', null, null]);
    await p.click('label:has-text("Uji Satu")'); await p.click('text=Simpan update'); await p.waitForSelector('text=Pilih status staging dulu');
    await p.click('label:has-text("Sudah pemberkasan")'); await p.click('label:has-text("KK terbaru")'); await p.click('label:has-text("Sertifikat SHM")');
    assert.equal(await p.textContent('#hitung'), '2 dari 12'); await p.fill('#f-k', 'berkas sebagian');
    await p.click('text=Simpan update'); await p.waitForSelector('text=Update tersimpan'); await p.waitForTimeout(700); await foto('2-sukses');
    assert.equal(b.ss.getSheetByName('Isian Staging Marketing').c[13][3], 'Sudah pemberkasan');
    await p.click('text=Isi nasabah lain'); assert.match(await p.innerText('#tugas'), /1 nasabah perlu dihubungi\. 1 sudah/); await foto('2-isi'); const kata = await p.textContent('#sapa p'); await p.click('#sapa .adegan'); assert.notEqual(await p.textContent('#sapa p'), kata);
    // kategori baru cukup ditambah di tabel spreadsheet
    const T = b.ss.getSheetByName('Isian Staging Marketing'); T.c.splice(T.c.findIndex(r => r[0] === '4'), 0, ['7', 'Tidak bisa dilanjutkan', 'Tidak memenuhi syarat atau ada kondisi lain.']); b.g.onEdit();
    await p.click('#muat'); await p.waitForTimeout(400); await p.click('label:has-text("Uji Dua")'); await p.click('label:has-text("Tidak bisa dilanjutkan")');
    assert.equal(await p.locator('#hitung').count(), 0); assert.match(await p.getAttribute('#f-k', 'placeholder'), /alasannya/); assert.equal(await p.locator('input[name=status]').last().getAttribute('value'), '7'); assert(await p.isVisible('text=Halo, Ani')); assert(!(await p.isVisible('#sapa .adegan'))); await foto('2-gagal');
    await p.click('text=Ganti nasabah');
    await p.click('nav >> text=Nasabah Saya'); assert.equal(await p.locator('details').count(), 2); await p.click('summary:has-text("Uji Satu")'); await p.waitForSelector('text=Takeover dari bank X'); await foto('3-nasabah');
    await p.click('nav >> text=Dashboard'); await bersih(); assert(!/Ani|Bayu/.test(await p.innerText('main'))); assert.match(await p.innerText('main'), /Belum tersambung/); assert.match(await p.innerText('main'), /1 dari 2 sudah diisi/); assert.match(await p.innerText('.capai'), /2 dari 2 nasabah diupdate|1 dari 2 nasabah diupdate/); assert.match(await p.innerText('tbody tr:first-child'), /N0001\s+Sudah pemberkasan/);
    // nomor marketing: hanya nomor sendiri yang tampil
    assert.equal(await p.textContent('#sapa .nomor'), ''); b.ss.getSheetByName('FAQ').appendRow(['Nomor Marketing', 'data', 'Bayu: +62 800-0000-0002; Ani: +62 800-0000-0001; Ani Lain: +62 800-0000-0003']); b.g.onEdit();
    await p.click('#muat'); await p.waitForSelector('#sapa .nomor:text-is("+62 800-0000-0001")'); assert(!/0000-000[23]/.test(await p.innerText('body')));
    // baris hasil rumus rekap DM di tab FAQ
    const kini = (await p.evaluate(() => D.sekarang)).slice(0, 10).split('-').reverse().join('/');
    b.ss.getSheetByName('FAQ').appendRow(['Rekap DM', 'data', `${kini}|1 - Pesan Awal|3#${kini}|2 - Konsultasi|2#18/12/2026|1 - Pesan Awal|4#||1`]); b.g.onEdit();
    await p.click('#muat'); await p.waitForSelector('text=Hari ini 5 DM masuk. Total 10 DM.'); await p.click('.kolom button[data-hari="2026-12-18"]'); assert.equal(await p.inputValue('#dm-t'), '2026-12-18'); await p.waitForSelector('[data-tip="Pesan Awal: 4 DM"]'); await p.waitForSelector('[data-tip="Konsultasi: 0 DM"]');
    assert(!/Ani|Bayu/.test(await p.innerText('main'))); await bersih(); await p.selectOption('#dm-t', '');
    // rumus baru: tab Rekap DM Harian, tanpa kolom tanggal DM
    b.ss.getSheetByName('FAQ').appendRow(['Rekap DM', 'terakhir diperbarui', `${kini}|1 - Baru DM, tidak merespon kembali|6#${kini}|2 - Sudah konsultasi|4`]); b.g.onEdit();
    await p.click('#muat'); await p.waitForSelector('text=Hari ini 10 DM diperbarui. Total 10 DM.'); await p.waitForSelector('[data-tip="Baru DM, tidak merespon kembali: 6 DM"]');
    assert.deepEqual(await p.evaluate(() => ['46385', '29/12/2026', '2026-12-29', 'Selasa, 29 Desember 2026', '1/1/2027', '?'].map(bacaTgl)), ['2026-12-29', '2026-12-29', '2026-12-29', '2026-12-29', '2027-01-01', '']); await p.waitForTimeout(500); await foto('4-dashboard');
    await p.click('nav >> text=FAQ'); assert.equal(await p.locator('h2:text-is("Rekap DM"), h2:text-is("Nomor Marketing")').count(), 0); assert(!/0000-000[23]/.test(await p.innerText('main'))); await p.click('summary:has-text("Mau pikir-pikir dulu")');  await p.waitForTimeout(400); await foto('5-keberatan'); await p.type('#q-f', 'ppjb'); assert.equal(await p.locator('details').count(), 1);
    for (const m of ['Isi Update', 'Nasabah Saya', 'Dashboard', 'FAQ']) { await p.click('nav >> text=' + m); assert.equal(await p.innerText('#sapa h2'), 'Halo, Ani'); }
    await p.waitForTimeout(700); await foto('5-faq'); await p.click('nav >> text=Nasabah Saya'); await p.waitForTimeout(700); await foto('5-nasabah'); await p.click('text=Uji Dua'); await p.click('details[open] >> text=Isi update'); await p.waitForTimeout(500); await foto('5-kecil');
    // dibuka lagi: langsung tampil dari salinan, walaupun server lambat
    jeda = 1500; await p.goto('about:blank'); await p.goto(U + '/#isi'); await p.waitForSelector('label:has-text("Uji Satu")', { timeout: 700 }); await p.waitForTimeout(1700); jeda = 0;
    // kode pribadi dipasang belakangan: perangkat yang sudah masuk harus masuk ulang
    b.g.buatPinMarketing(); const pin = b.ss.getSheetByName('Daftar Marketing').c.find(r => r[0] === 'Ani')[1];
    await p.goto('about:blank'); await p.goto(U + '/#isi'); await p.waitForSelector('text=Silakan masuk lagi'); assert(!(await p.content()).includes('Uji')); assert(!(await p.evaluate(() => JSON.stringify(localStorage))).includes('Uji'));
    await p.click('text=Kembali'); await masukTim(p, 'Ani', pin); await p.waitForSelector('text=Halo, Ani');
    await p.reload(); await p.waitForSelector('text=Halo, Ani');
    // admin
    await p.click('header >> text=Keluar'); await p.waitForSelector('main >> text=Marketing'); await p.click('main >> text=Admin'); await p.fill('#m-kode', b.props.PIN_ADMIN); await p.click('form button'); await p.click('nav >> text=Admin'); await p.waitForSelector('#a-0'); assert(!(await p.evaluate(() => JSON.stringify(localStorage))).includes('Uji'));
    await p.fill('#a-0', 'Bayu'); await p.fill('#a-1', 'Uji Baru'); await p.fill('#a-2', '+62 812-0000-0009'); await foto('6-admin');
    await p.click('form button'); await p.waitForSelector('text=Data nasabah tersimpan');
    await p.click('nav >> text=Dashboard'); await bersih(); await p.click('button.bar:has-text("Belum diisi")'); assert.equal(await p.locator('details').count(), 3);
    await p.click('nav >> text=Isi Update'); assert.equal(await p.locator('#tugas').count(), 0); assert.equal(await p.textContent('#sapa .nomor'), ''); await p.selectOption('#f-m', 'Bayu'); await p.waitForSelector('text=Uji Baru');
    const d = await (await br.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); d.on('pageerror', x => err.push(x.message)); d.setDefaultTimeout(5000);
    await d.goto(U + '/'); await d.waitForTimeout(900); await foto('7-pc-masuk', d); await masukTim(d, 'Ani', pin); await d.waitForTimeout(900); await foto('7-pc-isi', d); await d.click('nav >> text=Dashboard'); await d.waitForTimeout(1300); await foto('7-pc', d); await d.locator('.donat li[data-i="0"]').scrollIntoViewIfNeeded(); await d.waitForTimeout(200); await d.hover('.donat li[data-i="0"]'); await d.waitForSelector('#tip.ada:has-text("6 DM")'); assert.equal(await d.locator('.donat.ada circle.sorot').count(), 1); await d.click('text=Buka billboard'); assert.equal(await d.locator('.capai').count(), 0); assert(!/Ani/.test(await d.innerText('body'))); await bersih(d); await d.waitForTimeout(1300); await foto('8-billboard', d);
    assert.deepEqual(err, []); console.log('Semua tes browser lulus');
  } catch (x) { console.error(x, err); process.exitCode = 1; if (out) await p.screenshot({ path: out + '/gagal.png' }); }
  await br.close(); srv.close();
});
