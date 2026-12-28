// Tiruan kecil SpreadsheetApp supaya Code.gs bisa diuji tanpa akun Google.
const fs = require('fs'), vm = require('vm'), crypto = require('crypto');
const p2 = n => String(n).padStart(2, '0');
class Sheet {
  constructor(ss, name, rows = [], max = 1000) { Object.assign(this, { ss, name, max, cols: 26, frozen: 0, valid: {} }); this.c = rows.map(r => r.slice()); }
  getName() { return this.name; } getParent() { return this.ss; }
  getMaxRows() { return this.max; } getMaxColumns() { return this.cols; }
  getLastRow() { for (let i = this.c.length; i; i--) if ((this.c[i - 1] || []).some(x => x !== '' && x != null)) return i; return 0; }
  getLastColumn() { return Math.max(0, ...this.c.map(r => { for (let i = (r || []).length; i; i--) if (r[i - 1] !== '' && r[i - 1] != null) return i; return 0; })); }
  getFrozenRows() { return this.frozen; } setFrozenRows(n) { this.frozen = n; }
  insertRowAfter(n) { this.c.splice(n, 0, []); this.max++; } insertColumnAfter() { this.cols++; }
  getDataRange() { return this.getRange(1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn())); }
  appendRow(r) { this.getRange(this.getLastRow() + 1, 1, 1, r.length).setValues([r]); }
  getRange(r, c, h = 1, w = 1) { if (r < 1 || c < 1 || h < 1 || w < 1 || r + h - 1 > this.max || c + w - 1 > this.cols) throw new Error(`rentang salah ${this.name} ${r},${c},${h},${w}`); return new Range(this, r, c, h, w); }
}
const hitung = { n: 0 };
class Range {
  constructor(s, r, c, h, w) { Object.assign(this, { s, r, c, h, w }); }
  map(f) { hitung.n++; return Array.from({ length: this.h }, (_, i) => Array.from({ length: this.w }, (_, j) => f(this.r - 1 + i, this.c - 1 + j, i, j))); }
  getValues() { return this.map((r, c) => (this.s.c[r] || [])[c] ?? ''); }
  getDisplayValues() { return this.getValues().map(r => r.map(v => v instanceof Date ? fmt(v, this.s.ss.tz || 'Etc/GMT', 'dd/MM/yyyy HH:mm') : v === true ? 'TRUE' : v === false ? 'FALSE' : String(v))); }
  getDisplayValue() { return this.getDisplayValues()[0][0]; } getFormulas() { return this.map(() => ''); }
  setValues(v) { if (v.length !== this.h || v.some(r => r.length !== this.w)) throw new Error('ukuran tidak cocok'); this.map((r, c, i, j) => { let x = v[i][j]; if (typeof x === 'string') { if (x[0] === "'") x = x.slice(1); else if (x[0] === '=' || x[0] === '+') throw new Error('RUMUS TERTULIS: ' + x); } (this.s.c[r] ??= [])[c] = x; }); return this; }
  setValue(v) { return this.setValues(this.map(() => v)); }
  copyTo(t) { const v = this.getValues(); v.forEach((r, i) => r.forEach((x, j) => { (this.s.c[t.r - 1 + i] ??= [])[t.c - 1 + j] = x; })); }
  insertCheckboxes() { return this; } setNumberFormat() { return this; } setFontWeight() { return this; } setWrap() { return this; } setBackground() { return this; } setFontColor() { return this; }
  setDataValidation(v) { this.s.valid[this.c] = { v, r: this.r, h: this.h }; return this; }
}
const off = tz => tz === 'Asia/Jakarta' ? 7 : 0;
function fmt(d, tz, f) { if (typeof tz !== 'string') throw new Error('Invalid argument: timeZone. Should be of type: String'); const x = new Date(d.getTime() + off(tz) * 36e5); return f.replace(/'T'/, 'T').replace('yyyy', x.getUTCFullYear()).replace('MM', p2(x.getUTCMonth() + 1)).replace('dd', p2(x.getUTCDate())).replace('HH', p2(x.getUTCHours())).replace('mm', p2(x.getUTCMinutes())); }
module.exports = function (tabs, tz = 'Etc/GMT') {
  const ss = { tz, getSpreadsheetTimeZone: () => tz, getSheets: () => ss.s, getSheetByName: n => ss.s.find(x => x.name === n) || null, insertSheet: n => { const x = new Sheet(ss, n); ss.s.push(x); return x; } };
  ss.s = Object.entries(tabs).map(([n, r]) => new Sheet(ss, n, r));
  const cache = {};
  const props = {}, log = [], b = () => ({ requireValueInList(l) { this.l = l; return this; }, setAllowInvalid() { return this; }, build() { return this.l; } });
  const g = { console: { log: t => log.push(t) }, Date, JSON,
    SpreadsheetApp: { getActive: () => ss, flush() {}, getUi() { throw 0; }, newDataValidation: b },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, getAll: ks => Object.fromEntries(ks.filter(k => k in cache).map(k => [k, cache[k]])), put: (k, v) => { cache[k] = v; }, putAll: o => { for (const v of Object.values(o)) if (Buffer.byteLength(v) > 1e5) throw new Error('cache terlalu besar'); Object.assign(cache, o); } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    ContentService: { MimeType: {}, createTextOutput: t => ({ t, setMimeType() { return this; } }) },
    Utilities: { sleep() {}, getUuid: () => crypto.randomUUID(), formatDate: fmt, parseDate: (s, z) => { if (typeof z !== 'string') throw new Error('Invalid argument: timeZone. Should be of type: String'); return new Date(Date.parse(s + ':00Z') - off(z) * 36e5); } } };
  vm.createContext(g); vm.runInContext(fs.readFileSync(__dirname + '/../Code.gs', 'utf8'), g);
  return { ss, g, props, log, post: o => JSON.parse(g.doPost({ postData: { contents: JSON.stringify(o) } }).t) };
};
module.exports.hitung = hitung;
module.exports.contoh = () => ({
  'Daftar Calon Nasabah': [['No', 'Tanggal Masuk', 'Nama / Akun', 'Saluran', 'Kontak / Akun IG', 'Asal Masuk', 'Kategori', 'Ringkasan Kebutuhan & Data'], ['1', '18/12/2026', 'Uji Satu', 'IG', '@uji / +62 812-0000-0001', 'Iklan', '1', 'Takeover dari bank X']],
  'Rekap': [['No', 'Nama Nasabah', 'PJ Marketing', 'Kode Tahap', 'Nama Tahap'], ['1', 'Jangan Dibaca', 'Z', '1', 'x']],
  'Isian Staging Marketing': [['Isian Staging Marketing'], ['Diisi manual oleh PJ Marketing'], [], ['Kategori Status Staging (pilih salah satu)'], ['Kode', 'Kategori Status Staging', 'Penjelasan'], ['1', 'Masih tahap follow up', 'k1'], ['2', 'Sudah simulasi', 'k2'], ['3', 'Sudah BI checking', 'k3'], ['4', 'Sudah pemberkasan', 'k4'], ['5', 'Approval', 'k5'], [],
    ['Marketing', 'Nama Nasabah yang dipegang', 'Nomor HP Nasabah', 'Status Staging', 'Update Kondisi dengan Nasabah', 'Rencana Tindak Lanjut oleh Marketing'],
    ['Ani', 'Uji Satu', '+62 812-0000-0001'], ['Ani', 'Uji Dua', '+62 812-0000-0002'], ['Bayu', 'Uji Tiga <b>x</b>', '']]
});
