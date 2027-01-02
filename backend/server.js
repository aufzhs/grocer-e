import express from 'express';
import { DatabaseSync } from 'node:sqlite';
import faktur from './faktur.js';

const app = express();
app.use(express.json());

const db = new DatabaseSync('toko.db');
db.exec(`
  CREATE TABLE IF NOT EXISTS barang (
    kode TEXT PRIMARY KEY,
    nama TEXT NOT NULL,
    kategori TEXT NOT NULL,
    supplier TEXT NOT NULL,
    isi_per_besar INTEGER NOT NULL CHECK (isi_per_besar > 0),
    harga_besar INTEGER NOT NULL CHECK (harga_besar > 0),
    harga_kecil INTEGER NOT NULL CHECK (harga_kecil > 0),
    stok INTEGER NOT NULL CHECK (stok >= 0)
  );
  CREATE TABLE IF NOT EXISTS nomor_kode (awalan TEXT PRIMARY KEY, terakhir INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS kas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    jenis TEXT NOT NULL CHECK (jenis IN ('masuk', 'keluar')),
    nominal INTEGER NOT NULL CHECK (nominal > 0),
    keterangan TEXT NOT NULL,
    waktu TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS supplier (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nama TEXT NOT NULL UNIQUE COLLATE NOCASE,
    kontak TEXT NOT NULL,
    alamat TEXT NOT NULL
  )
`);

const teks = (t) => typeof t === 'string' && t.trim() !== '';
const cari = (kode) => db.prepare('SELECT * FROM barang WHERE kode = ?').get(kode);

//supplier
app.get('/api/supplier', (req, res) => {
  res.json(db.prepare('SELECT * FROM supplier ORDER BY nama').all());
});

app.post('/api/supplier', (req, res) => {
  const { nama, kontak, alamat } = req.body ?? {};
  if (!teks(nama) || !teks(kontak) || !teks(alamat)) {
    return res.status(400).json({ pesan: 'data tidak valid' });
  }
  if (db.prepare('SELECT 1 FROM supplier WHERE nama = ?').get(nama.trim())) {
    return res.status(400).json({ pesan: 'supplier sudah terdaftar' });
  }
  db.prepare('INSERT INTO supplier (nama, kontak, alamat) VALUES (?, ?, ?)')
    .run(nama.trim(), kontak.trim(), alamat.trim());
  res.status(201).json({ pesan: 'supplier tersimpan' });
});

app.delete('/api/supplier/:id', (req, res) => {
  const hasil = db.prepare('DELETE FROM supplier WHERE id = ?').run(req.params.id);
  if (hasil.changes === 0) return res.status(404).json({ pesan: 'tidak ditemukan' });
  res.json({ pesan: 'Mitra dihapus' });
});

//barang
app.get('/api/barang', (req, res) => {
  res.json(db.prepare('SELECT * FROM barang ORDER BY kategori, nama').all());
});

function buatKode(supplier) {
  const awalan = supplier.toUpperCase()
    .replace(/\b(PT|CV|UD|TOKO)\b/g, '')
    .replace(/[^A-Z]/g, '')
    .slice(0, 3) || 'BRG';
  let kode;
  do {
    const { terakhir } = db.prepare(`
      INSERT INTO nomor_kode VALUES (?, 1)
      ON CONFLICT(awalan) DO UPDATE SET terakhir = terakhir + 1
      RETURNING terakhir
    `).get(awalan);
    kode = awalan + String(terakhir).padStart(3, '0');
  } while (cari(kode));
  return kode;
}

app.post('/api/barang', (req, res) => {
  const { nama, kategori, supplier, isi_per_besar, harga_besar, harga_kecil } = req.body ?? {};
  const bulat = (n, min) => Number.isInteger(n) && n >= min;
  if (!teks(nama) || !teks(kategori) || !teks(supplier) || !bulat(isi_per_besar, 1) ||
      !bulat(harga_besar, 1) || !bulat(harga_kecil, 1)) {
    return res.status(400).json({ pesan: 'data tidak valid' });
  }
  if (!db.prepare('SELECT 1 FROM supplier WHERE nama = ?').get(supplier)) {
    return res.status(400).json({ pesan: 'supplier belum terdaftar' });
  }
  const kode = buatKode(supplier);
  db.prepare('INSERT INTO barang VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(kode, nama.trim(), kategori.trim(), supplier.trim(), isi_per_besar,
      harga_besar, harga_kecil, 0);
  res.status(201).json(cari(kode));
});

app.post('/api/barang/:kode/jual', (req, res) => {
  const { kode } = req.params;
  const { jumlah, satuan } = req.body ?? {};
  const b = cari(kode);
  if (!b || !['besar', 'kecil'].includes(satuan) || !Number.isInteger(jumlah) || jumlah <= 0) {
    return res.status(400).json({ pesan: 'permintaan tidak valid' });
  }
  const keluar = satuan === 'besar' ? jumlah * b.isi_per_besar : jumlah;
  const hasil = db.prepare('UPDATE barang SET stok = stok - ? WHERE kode = ? AND stok >= ?')
    .run(keluar, kode, keluar);
  if (hasil.changes === 0) return res.status(400).json({ pesan: 'stok kurang' });
  res.json(cari(kode));
});

app.delete('/api/barang/:kode', (req, res) => {
  const hasil = db.prepare('DELETE FROM barang WHERE kode = ?').run(req.params.kode);
  if (hasil.changes === 0) return res.status(404).json({ pesan: 'barang tidak ditemukan' });
  res.json({ pesan: 'barang dihapus' });
});

//kas
app.get('/api/kas', (req, res) => {
  const daftar = db.prepare('SELECT * FROM kas ORDER BY id DESC').all();
  const { saldo } = db
    .prepare(`SELECT COALESCE(SUM(CASE WHEN jenis = 'masuk' THEN nominal ELSE -nominal END), 0) AS saldo FROM kas`)
    .get();
  res.json({ saldo, daftar });
});

app.post('/api/kas', (req, res) => {
  const { jenis, nominal, keterangan } = req.body ?? {};
  if (!['masuk', 'keluar'].includes(jenis) || !Number.isInteger(nominal) || nominal <= 0 || !teks(keterangan)) {
    return res.status(400).json({ pesan: 'data tidak valid' });
  }
  db.prepare('INSERT INTO kas (jenis, nominal, keterangan) VALUES (?, ?, ?)')
    .run(jenis, nominal, keterangan.trim());
  res.status(201).json({ pesan: 'tercatat' });
});

app.delete('/api/kas/:id', (req, res) => {
  const hasil = db.prepare('DELETE FROM kas WHERE id = ?').run(req.params.id);
  if (hasil.changes === 0) return res.status(404).json({ pesan: 'barang tidak ditemukan' });
  res.json({ pesan: 'barang dihapus' });
});

faktur(app, db);

app.listen(3000);