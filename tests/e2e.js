// Menjalankan web + Code.gs (tiruan spreadsheet) di browser sungguhan. node tests/e2e.js [folder-screenshot]
const http = require('http'), fs = require('fs'), assert = require('assert'), buat = require('./mock'), { chromium } = require('playwright');
const out = process.argv[2], b = buat(buat.contoh()); b.g.siapkan();
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
let jeda = 0;
const srv = http.createServer((q, r) => {
  if (q.method === 'POST') { let t = ''; q.on('data', c => t += c).on('end', () => setTimeout(() => r.end(JSON.stringify(b.post(JSON.parse(t)))), jeda)); }
  else r.setHeader('content-type', 'text/html').end(html.replace(/API_URL = '.*?'/, "API_URL = '/api'"));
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
    await p.goto(U + '/'); await p.waitForSelector('text=Masuk sebagai'); await foto('0-awal');
    await p.click('main >> text=Admin'); await p.fill('#m-kode', 'salah'); await foto('1-admin'); await p.click('form button'); await p.waitForSelector('text=salah.'); await p.click('text=Kembali');
    if (!v3) { await masukTim(p, 'Ani', 'ngawur'); await p.waitForSelector('text=Kode salah untuk nama ini'); assert.equal(await p.inputValue('#m-nama'), 'Ani'); await foto('1-marketing'); await p.click('text=Kembali'); }
    await masukTim(p, 'Ani', tim); await p.waitForSelector('text=Masuk sebagai Ani');
    assert(!(await p.content()).includes('Uji Tiga')); assert.equal(await p.locator('nav >> text=Admin').count(), 0);
    await p.click('label:has-text("Uji Satu")'); await p.click('text=Simpan update'); await p.waitForSelector('text=Pilih status staging dulu');
    await p.click('label:has-text("Sudah pemberkasan")'); await p.click('label:has-text("KK terbaru")'); await p.click('label:has-text("Sertifikat SHM")');
    assert.equal(await p.textContent('#hitung'), '2 dari 12'); await p.fill('#f-k', 'berkas sebagian');
    await p.click('text=Simpan update'); await p.waitForSelector('text=Update tersimpan');
    assert.equal(b.ss.getSheetByName('Isian Staging Marketing').c[13][3], 'Sudah pemberkasan');
    await p.click('text=Isi nasabah lain'); await foto('2-isi');
    // kategori baru cukup ditambah di tabel spreadsheet
    const T = b.ss.getSheetByName('Isian Staging Marketing'); T.c.splice(T.c.findIndex(r => r[0] === '4'), 0, ['7', 'Tidak bisa dilanjutkan', 'Tidak memenuhi syarat atau ada kondisi lain.']); b.g.onEdit();
    await p.click('#muat'); await p.waitForTimeout(400); await p.click('label:has-text("Uji Dua")'); await p.click('label:has-text("Tidak bisa dilanjutkan")');
    assert.equal(await p.locator('#hitung').count(), 0); assert.match(await p.getAttribute('#f-k', 'placeholder'), /alasannya/); assert.equal(await p.locator('input[name=status]').last().getAttribute('value'), '7'); await foto('2-gagal');
    await p.click('text=Ganti nasabah');
    await p.click('nav >> text=Nasabah Saya'); assert.equal(await p.locator('details').count(), 2); await p.click('summary:has-text("Uji Satu")'); await p.waitForSelector('text=Takeover dari bank X'); await foto('3-nasabah');
    await p.click('nav >> text=Dashboard'); await bersih(); assert(!/Ani|Bayu/.test(await p.innerText('main'))); assert.match(await p.innerText('main'), /Belum tersambung/); assert.match(await p.innerText('main'), /1 dari 2 sudah diisi/); assert.match(await p.innerText('tbody tr:first-child'), /N0001\s+Sudah pemberkasan/);
    // baris hasil rumus rekap DM di tab FAQ
    const kini = (await p.evaluate(() => D.sekarang)).slice(0, 10).split('-').reverse().join('/');
    b.ss.getSheetByName('FAQ').appendRow(['Rekap DM', 'data', `${kini}|1 - Pesan Awal|3#${kini}|2 - Konsultasi|2#18/12/2026|1 - Pesan Awal|4#||1`]); b.g.onEdit();
    await p.click('#muat'); await p.waitForSelector('text=Hari ini 5 DM masuk. Total 10 DM.'); await p.selectOption('#dm-t', '2026-12-18'); await p.waitForSelector('[title="Pesan Awal: 4 DM"]'); await p.waitForSelector('[title="Konsultasi: 0 DM"]');
    assert(!/Ani|Bayu/.test(await p.innerText('main'))); await bersih(); await p.selectOption('#dm-t', '');
    // rumus baru: tab Rekap DM Harian, tanpa kolom tanggal DM
    b.ss.getSheetByName('FAQ').appendRow(['Rekap DM', 'terakhir diperbarui', `${kini}|1 - Baru DM, tidak merespon kembali|6#${kini}|2 - Sudah konsultasi|4`]); b.g.onEdit();
    await p.click('#muat'); await p.waitForSelector('text=Hari ini 10 DM diperbarui. Total 10 DM.'); await p.waitForSelector('[title="Baru DM, tidak merespon kembali: 6 DM"]');
    assert.deepEqual(await p.evaluate(() => ['46385', '29/12/2026', '2026-12-29', 'Selasa, 29 Desember 2026', '1/1/2027', '?'].map(bacaTgl)), ['2026-12-29', '2026-12-29', '2026-12-29', '2026-12-29', '2027-01-01', '']); await foto('4-dashboard');
    await p.click('nav >> text=FAQ'); assert.equal(await p.locator('h2:text-is("Rekap DM")').count(), 0); await p.type('#q-f', 'ppjb'); assert.equal(await p.locator('details').count(), 1);
    // dibuka lagi: langsung tampil dari salinan, walaupun server lambat
    jeda = 1500; await p.goto('about:blank'); await p.goto(U + '/#isi'); await p.waitForSelector('label:has-text("Uji Satu")', { timeout: 700 }); await p.waitForTimeout(1700); jeda = 0;
    // kode pribadi dipasang belakangan: perangkat yang sudah masuk harus masuk ulang
    b.g.buatPinMarketing(); const pin = b.ss.getSheetByName('Daftar Marketing').c.find(r => r[0] === 'Ani')[1];
    await p.goto('about:blank'); await p.goto(U + '/#isi'); await p.waitForSelector('text=Silakan masuk lagi'); assert(!(await p.content()).includes('Uji')); assert(!(await p.evaluate(() => JSON.stringify(localStorage))).includes('Uji'));
    await p.click('text=Kembali'); await masukTim(p, 'Ani', pin); await p.waitForSelector('text=Masuk sebagai Ani');
    await p.reload(); await p.waitForSelector('text=Masuk sebagai Ani');
    // admin
    await p.click('header >> text=Keluar'); await p.waitForSelector('main >> text=Marketing'); await p.click('main >> text=Admin'); await p.fill('#m-kode', b.props.PIN_ADMIN); await p.click('form button'); await p.click('nav >> text=Admin'); await p.waitForSelector('#a-0'); assert(!(await p.evaluate(() => JSON.stringify(localStorage))).includes('Uji'));
    await p.fill('#a-0', 'Bayu'); await p.fill('#a-1', 'Uji Baru'); await p.fill('#a-2', '+62 812-0000-0009'); await foto('6-admin');
    await p.click('form button'); await p.waitForSelector('text=Data nasabah tersimpan');
    await p.click('nav >> text=Dashboard'); await bersih(); await p.click('button.bar:has-text("Belum diisi")'); assert.equal(await p.locator('details').count(), 3);
    await p.click('nav >> text=Isi Update'); await p.selectOption('#f-m', 'Bayu'); await p.waitForSelector('text=Uji Baru');
    const d = await (await br.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); d.on('pageerror', x => err.push(x.message)); d.setDefaultTimeout(5000);
    await d.goto(U + '/'); await masukTim(d, 'Ani', pin); await d.click('nav >> text=Dashboard'); await d.click('text=Buka billboard'); await bersih(d); await foto('8-billboard', d);
    assert.deepEqual(err, []); console.log('Semua tes browser lulus');
  } catch (x) { console.error(x, err); process.exitCode = 1; if (out) await p.screenshot({ path: out + '/gagal.png' }); }
  await br.close(); srv.close();
});
