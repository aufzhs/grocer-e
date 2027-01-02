import { DatabaseSync } from 'node:sqlite';
import { copyFileSync, constants } from 'node:fs';

copyFileSync('toko.db', 'toko-cadangan.db', constants.COPYFILE_EXCL);
const db = new DatabaseSync('toko.db');

db.exec(`
  BEGIN;
  ALTER TABLE barang RENAME COLUMN isi_per_besar TO isi_dus;
  ALTER TABLE barang RENAME COLUMN harga_besar TO harga_dus;
  ALTER TABLE barang RENAME COLUMN harga_kecil TO harga_utama;
  ALTER TABLE barang ADD COLUMN isi_pak INTEGER NOT NULL DEFAULT 1;
  ALTER TABLE barang ADD COLUMN harga_pak INTEGER NOT NULL DEFAULT 0;
  UPDATE barang SET harga_pak = harga_utama;

  ALTER TABLE faktur_item RENAME TO faktur_item_lama;
  CREATE TABLE faktur_item (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    faktur_id INTEGER NOT NULL,
    kode TEXT NOT NULL,
    satuan TEXT NOT NULL CHECK (satuan IN ('dus', 'pak', 'utama')),
    nama_barang TEXT NOT NULL,
    jumlah INTEGER NOT NULL CHECK (jumlah > 0),
    harga_beli INTEGER NOT NULL CHECK (harga_beli > 0)
  );
  INSERT INTO faktur_item
    SELECT id, faktur_id, kode, CASE satuan WHEN 'besar' THEN 'dus' ELSE 'utama' END,
           nama_barang, jumlah, harga_beli
    FROM faktur_item_lama;
  DROP TABLE faktur_item_lama;
  COMMIT;
`);
console.log('Migrasi selesai');