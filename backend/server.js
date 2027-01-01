import express from 'express';
import { DatabaseSync } from 'node:sqlite';
import faktur from './faktur.js';

const app = express();
app.use(express.json());

const db = new DatabaseSync('toko.db');
db.exec(`
  CREATE TABLE IF NOT EXISTS barang (
    id TEXT PRIMARY KEY AUTOINCREMENT,
    nama TEXT NOT NULL,
    stok INTEGER NOT NULL CHECK (stok >= 0)
  )
`);

app.get('/api/barang', (req, res) => {
  res.json(db.prepare('SELECT * FROM barang').all());
});

//tambah barang
app.post('/api/barang', (req, res) => {
  const { nama, stok } = req.body ?? {};
  if (typeof nama !== 'string' || !nama.trim() || !Number.isInteger(stok) || stok < 0) {
    return res.status(400).json({ pesan: 'data invalid' });
  }

  const hasil = db
    .prepare('INSERT INTO barang (nama, stok) VALUES (?, ?)')
    .run(nama.trim(), stok);

  res.status(201).json({ id: Number(hasil.lastInsertRowid), nama: nama.trim(), stok });
});

//jual
app.post('/api/barang/:id/jual', (req, res) => {
  const id = Number(req.params.id);
  const jumlah = req.body?.jumlah;

  if (!Number.isInteger(jumlah) || jumlah<=0){
    return res.status(400).json({pesan: 'request invalid'});
  }

  const hasil = db
    .prepare('UPDATE barang SET stok = stok - ? WHERE id = ? AND stok >= ?')
    .run(jumlah, id, jumlah);

  // 3. kalau hasil.changes === 0, balas 400
  //    (barang tidak ada atau stok kurang)
  if (hasil.changes === 0) return res.status(400).json({pesan: 'barang tidak ditemukan atau stok kurang'})

  // 4. balas dengan data barang terbaru:
  res.json(db.prepare('SELECT * FROM barang WHERE id = ?').get(id));
});

//delete
app.delete('/api/barang/:id', (req, res) => {
  const id = Number(req.params.id);

  const hasil = db
    .prepare("DELETE FROM barang WHERE id = ?")
    .run(id);
  
  //no changes
  if (hasil.changes === 0) return res.status(404).json({pesan: 'request invalid'});
  //berhasil
  return res.json({pesan: 'barang dihapus'});
});

app.post('/api/barang/:id/restok', (req, res) => {
  const id = Number(req.params.id);
  const jumlah = req.body?.jumlah;

  if (!Number.isInteger(jumlah) || jumlah <= 0) {
    return res.status(400).json({ pesan: 'jumlah tidak valid' });
  }

  const hasil = db
    .prepare('UPDATE barang SET stok = stok + ? WHERE id = ?')
    .run(jumlah, id);

  if (hasil.changes === 0) return res.status(404).json({ pesan: 'barang tidak ditemukan' });

  res.json(db.prepare('SELECT * FROM barang WHERE id = ?').get(id));
});

db.exec(`
  CREATE TABLE IF NOT EXISTS kas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    jenis TEXT NOT NULL CHECK (jenis IN ('masuk', 'keluar')),
    nominal INTEGER NOT NULL CHECK (nominal > 0),
    keterangan TEXT NOT NULL,
    waktu TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

app.get('/api/kas', (req, res) => {
  const daftar = db.prepare('SELECT * FROM kas ORDER BY id DESC').all();
  const { saldo } = db
    .prepare(`SELECT COALESCE(SUM(CASE WHEN jenis = 'masuk' THEN nominal ELSE -nominal END), 0) AS saldo FROM kas`)
    .get();
  res.json({ saldo, daftar });
});

app.post('/api/kas', (req, res) => {
  const { jenis, nominal, keterangan } = req.body ?? {};
  if (!['masuk', 'keluar'].includes(jenis) || !Number.isInteger(nominal) || nominal <= 0 ||
      typeof keterangan !== 'string' || !keterangan.trim()) {
    return res.status(400).json({ pesan: 'data tidak valid' });
  }
  db.prepare('INSERT INTO kas (jenis, nominal, keterangan) VALUES (?, ?, ?)')
    .run(jenis, nominal, keterangan.trim());
  res.status(201).json({ pesan: 'tercatat' });
});

faktur(app, db);

app.listen(3000);