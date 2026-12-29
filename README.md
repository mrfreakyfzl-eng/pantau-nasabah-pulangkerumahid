# Pantaudarirumah

Web untuk marketing mengisi update nasabah harian. Semua data disimpan di Google Spreadsheet; repo ini hanya berisi tampilan dan kode penghubung, tanpa data nasabah.

- `index.html`: web-nya (GitHub Pages)
- `logo.svg`: logo
- `Code.gs`: penghubung ke spreadsheet (Google Apps Script)

## Pemasangan (sekali saja, sekitar 10 menit)

Lakukan di komputer, dengan akun Google pemilik spreadsheet.

**1. Tutup akses publik spreadsheet.** Bagikan > Akses umum > **Dibatasi**. Lakukan ini sebelum langkah 2: siapa pun yang bisa mengedit spreadsheet juga bisa mengubah skrip dan melihat PIN admin. Web tetap jalan walau spreadsheet dibatasi.

**2. Pasang skrip.**
1. Di spreadsheet: Ekstensi > Apps Script.
2. Hapus isi yang ada, tempel seluruh isi `Code.gs`, lalu simpan.
3. Pilih fungsi `siapkan`, klik **Jalankan**, dan setujui izinnya. Jika muncul "Google belum memverifikasi aplikasi ini", klik Lanjutan > Buka proyek (ini skrip Anda sendiri).
4. Kembali ke spreadsheet dan muat ulang. Menu **Pantau KPR** muncul. Pilih **2. Lihat kode akses** untuk melihat kode tim dan PIN admin.

**3. Terbitkan skrip.** Di Apps Script: Terapkan > Deployment baru > jenis **Aplikasi web**.
- Jalankan sebagai: **Saya**
- Yang memiliki akses: **Siapa saja**

Salin URL yang berakhiran `/exec`.

**4. Sambungkan web.** Di `index.html`, tempel URL tadi ke `const API_URL = '';`. 

**5. Aktifkan GitHub Pages.** Settings > Pages > Deploy from a branch > `main` / root.

**6. Bagikan.** Buka web > Admin > masuk dengan PIN admin > **Salin tautan**, lalu kirim ke marketing.

## Yang berubah di spreadsheet saat `siapkan` dijalankan

- Tab **Isian Staging Marketing**: ditambah kolom `ID Nasabah` dan `Update Terakhir`, satu baris status "Tidak merespon selama 2 minggu", dan dropdown status diperbarui.
- Tab baru: `Riwayat Update`, `Checklist Berkas`, `Master Berkas`, `FAQ`, `Daftar Marketing`.
- Tab lain tidak diubah. `Daftar Calon Nasabah` hanya dibaca.

## Perlu diketahui

- Layar masuk: pilih Marketing atau Admin. Marketing memilih nama dan memasukkan kodenya, lalu hanya menerima data nasabahnya sendiri. Penyaringan terjadi di skrip, bukan di tampilan.
- Kode marketing: PIN pribadi di tab `Daftar Marketing` (buat lewat Pantau KPR > **3. Buat PIN tiap marketing**). Nama yang belum punya PIN memakai kode tim, sehingga rekan lain juga bisa membukanya.
- Dashboard tidak memuat nama nasabah dan marketing. Status per nasabah hanya memakai ID: marketing melihat miliknya, admin melihat semua. Billboard hanya berisi jumlah.
- Rekap DM di dashboard berasal dari satu rumus di tab `FAQ` (kategori `Rekap DM`) yang merangkum tab `Rekap DM Harian`. Rumusnya disalin dari dashboard admin. Jangan hapus baris itu.
- **Tugas hari ini** (menu Isi Update) memuat nasabah yang lama tanpa kabar, berkasnya kurang, atau statusnya kosong. Nasabah yang sudah diupdate hari ini, sudah approval, atau berhenti tidak ditagih.
- Contoh pesan WhatsApp ada di `PESAN` dan jawaban keberatan ada di `KEBERATAN`, keduanya di `index.html`. Jawaban keberatan bisa diganti lewat tab `FAQ`: tulis pertanyaan yang sama persis.
- Nomor telepon marketing dibaca dari satu baris di tab `FAQ`: kategori `Nomor Marketing`, pertanyaan `data`, jawaban `Nama: nomor; Nama: nomor`. Web hanya menampilkan nomor milik yang masuk. Jangan menulis nomor di repo ini karena repo publik.
- Rekap per marketing ada di menu Admin.
- Daftar nama marketing tampil di layar masuk tanpa kode. Data lain tidak.
- 10 kali salah kode untuk satu nama akan mengunci nama itu 15 menit.
- Jika ada yang keluar dari tim, ganti PIN-nya dan kode tim.
- Tab `Riwayat Update` berisi satu baris per nasabah. Isian marketing mengganti baris itu, termasuk tanggalnya, jadi isian sebelumnya tidak tersimpan. Baris baru hanya dibuat untuk nasabah yang belum ada di sana.
- Supaya cepat, skrip menyimpan salinan data maksimal 5 menit. Perubahan lewat web atau diketik di spreadsheet langsung membuang salinan itu; menghapus baris bisa baru terlihat setelah 5 menit.
- Buka URL `/exec` di browser untuk melihat `versi` skrip yang aktif.
- Setelah mengubah `Code.gs`: Terapkan > Kelola deployment > ikon pensil > Versi: **Versi baru** > Terapkan. Jangan membuat deployment baru: URL lama akan tetap menjalankan skrip lama.
- Status staging ditambah atau diubah di tabel Kategori Status Staging, tanpa mengubah skrip. Nama yang memuat "tidak bisa", "tidak memenuhi", "gagal", atau "batal" dianggap berhenti: tanpa ceklis berkas dan tanpa pengingat tindak lanjut.

## Tes

`node tests/test.js` dan `node tests/e2e.js` (perlu Playwright).
