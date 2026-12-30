import express from 'express';
import { DatabaseSync } from 'node:sqlite';

const app = express();
app.use(express.json());

const db = new DatabaseSync('toko.db');
db.exec(`
  CREATE TABLE IF NOT EXISTS barang (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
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
  return res.status(201).json({pesan: 'barang dihapus'});
});

app.listen(3000);