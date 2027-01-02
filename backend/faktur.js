export default function faktur(app, db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS faktur (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      supplier TEXT NOT NULL,
      jatuh_tempo TEXT NOT NULL,
      total INTEGER NOT NULL,
      lunas INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS faktur_item (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      faktur_id INTEGER NOT NULL,
      kode TEXT NOT NULL,
      satuan TEXT NOT NULL CHECK (satuan IN ('besar', 'kecil')),
      nama_barang TEXT NOT NULL,
      jumlah INTEGER NOT NULL CHECK (jumlah > 0),
      harga_beli INTEGER NOT NULL CHECK (harga_beli > 0)
    );
  `);

  // semua perintah berhasil, atau semua dibatalkan
  function transaksi(kerja) {
    db.exec('BEGIN');
    try {
      kerja();
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  const bulatPositif = (n) => Number.isInteger(n) && n > 0;

  app.get('/api/faktur', (req, res) => {
    res.json(db.prepare('SELECT * FROM faktur ORDER BY lunas, jatuh_tempo').all());
  });

  app.get('/api/faktur/:id/items', (req, res) => {
    res.json(db.prepare('SELECT * FROM faktur_item WHERE faktur_id = ?').all(Number(req.params.id)));
  });

  app.post('/api/faktur', (req, res) => {
    const { supplier, jatuh_tempo, items } = req.body ?? {};
    const cariBarang = db.prepare('SELECT * FROM barang WHERE kode = ?');

    const valid =
      typeof supplier === 'string' && supplier.trim() &&
      /^\d{4}-\d{2}-\d{2}$/.test(jatuh_tempo) &&
      Array.isArray(items) && items.length > 0 &&
      items.every((i) => typeof i?.kode === 'string' && ['besar', 'kecil'].includes(i.satuan) &&
        bulatPositif(i.jumlah) &&
        bulatPositif(i.harga_beli) && cariBarang.get(i.kode)?.supplier === supplier);
    if (!valid) return res.status(400).json({ pesan: 'data faktur tidak valid' });

    const total = items.reduce((t, i) => t + i.jumlah * i.harga_beli, 0);

    transaksi(() => {
      const { lastInsertRowid } = db
        .prepare('INSERT INTO faktur (supplier, jatuh_tempo, total) VALUES (?, ?, ?)')
        .run(supplier.trim(), jatuh_tempo, total);

      for (const i of items) {
        db.prepare(`INSERT INTO faktur_item (faktur_id, kode, satuan, nama_barang, jumlah, harga_beli)
                    VALUES (?, ?, ?, ?, ?, ?)`)
          .run(lastInsertRowid, i.kode, i.satuan, cariBarang.get(i.kode).nama, i.jumlah, i.harga_beli);
        db.prepare(`UPDATE barang SET stok = stok + ? * (CASE WHEN ? = 'besar' THEN isi_per_besar ELSE 1 END)
                    WHERE kode = ?`)
          .run(i.jumlah, i.satuan, i.kode);
      }
    });

    res.status(201).json({ pesan: 'faktur tersimpan' });
  });

  app.post('/api/faktur/:id/bayar', (req, res) => {
    const f = db.prepare('SELECT * FROM faktur WHERE id = ? AND lunas = 0').get(Number(req.params.id));
    if (!f) return res.status(404).json({ pesan: 'faktur tidak ada atau sudah lunas' });

    transaksi(() => {
      db.prepare('UPDATE faktur SET lunas = 1 WHERE id = ?').run(f.id);
      db.prepare("INSERT INTO kas (jenis, nominal, keterangan) VALUES ('keluar', ?, ?)")
        .run(f.total, `Bayar faktur ${f.supplier}`);
    });

    res.json({ pesan: 'lunas' });
  });

  app.delete('/api/faktur/:id', (req, res) => {
    const hasil = db.prepare('DELETE FROM faktur WHERE id = ?').run(req.params.id);
    if (hasil.changes === 0) return res.status(404).json({ pesan: 'barang tidak ditemukan' });
    res.json({ pesan: 'barang dihapus' });
  });
}