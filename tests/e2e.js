// Menjalankan web + Code.gs (tiruan spreadsheet) di browser sungguhan. node tests/e2e.js [folder-screenshot]
const http = require('http'), fs = require('fs'), assert = require('assert'), buat = require('./mock'), { chromium } = require('playwright');
const out = process.argv[2], b = buat(buat.contoh()); b.g.siapkan();
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const srv = http.createServer((q, r) => {
  if (q.method === 'POST') { let t = ''; q.on('data', c => t += c).on('end', () => r.end(JSON.stringify(b.post(JSON.parse(t))))); }
  else r.setHeader('content-type', 'text/html').end(html.replace(/API_URL = '.*?'/, q.url === '/demo' ? "API_URL = ''" : "API_URL = '/api'"));
}).listen(0, async () => {
  const U = 'http://localhost:' + srv.address().port, br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage(), err = [];
  p.on('pageerror', x => err.push(x.message)); p.setDefaultTimeout(5000);
  const foto = async (n, pg = p) => { if (out) await pg.screenshot({ path: `${out}/${n}.png`, fullPage: true }); assert(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'melebar: ' + n); };
  try {
    await p.goto(U + '/'); await p.fill('#kode', 'salah'); await p.click('form button'); await p.waitForSelector('text=Kode akses salah');
    await p.goto('about:blank'); await p.goto(U + '/#kode=' + b.props.KODE_TIM);
    await p.selectOption('#f-m', 'Ani'); assert(!p.url().includes('kode'));
    await p.click('label:has-text("Uji Satu")'); await p.click('text=Simpan update'); await p.waitForSelector('text=Pilih status staging dulu');
    await p.click('label:has-text("Sudah pemberkasan")'); await p.click('label:has-text("KK terbaru")'); await p.click('label:has-text("Sertifikat SHM")');
    assert.equal(await p.textContent('#hitung'), '2 dari 12');
    await p.fill('#f-k', 'berkas sebagian'); await foto('1-isi');
    await p.click('text=Simpan update'); await p.waitForSelector('text=Update tersimpan');
    assert.equal(b.ss.getSheetByName('Isian Staging Marketing').c[13][3], 'Sudah pemberkasan');
    await p.click('text=Isi nasabah lain'); await foto('2-pilih');
    await p.click('nav >> text=Nasabah'); await p.click('summary:has-text("Uji Satu")'); await p.waitForSelector('text=Takeover dari bank X'); await foto('3-nasabah');
    await p.type('#c-q', 'tiga'); assert.equal(await p.inputValue('#c-q'), 'tiga'); assert.equal(await p.locator('details').count(), 1); assert.equal(await p.locator('summary b').count(), 0);
    await p.click('nav >> text=Dashboard'); await foto('4-dashboard');
    await p.click('nav >> text=FAQ'); await p.type('#q-f', 'ppjb'); assert.equal(await p.locator('details').count(), 1); await foto('5-faq');
    await p.click('nav >> text=Admin'); await p.fill('#pin', 'ngawur'); await p.click('form button'); await p.waitForSelector('text=PIN admin salah');
    await p.fill('#pin', b.props.PIN_ADMIN); await p.click('form button'); await p.fill('#a-0', 'Bayu'); await p.fill('#a-1', 'Uji Baru'); await p.fill('#a-2', '+62 812-0000-0009'); await foto('6-admin');
    await p.click('form button'); await p.waitForSelector('text=Data nasabah tersimpan');
    await p.click('text=Keluar dari admin'); await p.waitForSelector('#f-m'); await p.selectOption('#f-m', 'Bayu'); await p.waitForSelector('text=Uji Baru');
    const d = await (await br.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); d.on('pageerror', x => err.push(x.message));
    await d.goto(U + '/demo'); await d.click('nav >> text=Dashboard'); await foto('7-dashboard-pc', d); await d.click('text=Buka billboard'); await foto('8-billboard', d);
    assert.deepEqual(err, []); console.log('Semua tes browser lulus');
  } catch (x) { console.error(x, err); process.exitCode = 1; if (out) await p.screenshot({ path: out + '/gagal.png' }); }
  await br.close(); srv.close();
});
