import { useEffect, useState } from 'react';

const label = {
  nama: 'Nama barang', kategori: 'Kategori', supplier: 'Supplier',
  isi_per_besar: 'Isi per kemasan besar', harga_besar: 'Harga jual besar',
  harga_kecil: 'Harga jual kecil',
};
const teks = ['nama', 'kategori', 'supplier'];
const awal = Object.fromEntries(Object.keys(label).map((k) => [k, '']));
const rupiah = (n) => 'Rp ' + n.toLocaleString('id-ID');

export default function Stok() {
  const [barang, setBarang] = useState([]);
  const [supplier, setSupplier] = useState([]);
  const [form, setForm] = useState(awal);
  const [pesan, setPesan] = useState('');

  const muat = () => fetch('/api/barang').then((r) => r.json()).then(setBarang);
  useEffect(() => {
    muat();
    fetch('/api/supplier').then((r) => r.json()).then(setSupplier);
  }, []);

  async function kirim(url, method, body) {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
    const data = await res.json();
    setPesan(res.ok ? '' : data.pesan);
    if (res.ok) muat();
    return res.ok;
  }

  async function tambah(e) {
    e.preventDefault();
    const data = Object.fromEntries(
      Object.entries(form).map(([k, v]) => [k, teks.includes(k) ? v : Number(v)])
    );
    const ok = await kirim('/api/barang', 'POST', data);
    if (ok) setForm(awal);
  }

  function jual(b, satuan) {
    const input = window.prompt(`Jual ${b.nama} (kemasan ${satuan}), berapa?`);
    if (input === null) return;
    kirim(`/api/barang/${b.kode}/jual`, 'POST', { satuan, jumlah: Number(input) });
  }

  return (
    <>
      <h1>Stok Barang</h1>
      <form onSubmit={tambah}>
        {Object.keys(awal).map((k) => k === 'supplier' ? (
          <select key={k} value={form.supplier} required
            onChange={(e) => setForm({ ...form, supplier: e.target.value })}>
            <option value="">Pilih supplier</option>
            {supplier.map((s) => <option key={s.id} value={s.nama}>{s.nama}</option>)}
          </select>
        ) : (
          <input key={k} placeholder={label[k]} value={form[k]} required
            type={teks.includes(k) ? 'text' : 'number'} min="0"
            onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
        ))}
        <button>Tambah</button>
      </form>
      {pesan && <p>{pesan}</p>}

      <ul>
        {barang.map((b) => (
          <li key={b.kode}>
            <div style={{ width: '100%' }}>
              <strong>{b.kode} - {b.nama}</strong>
              <div>{b.kategori} · {b.supplier}</div>
              <div>
                Stok: {b.stok} kecil ({Math.floor(b.stok / b.isi_per_besar)} besar + {b.stok % b.isi_per_besar} kecil)
              </div>
              <div>Besar (isi {b.isi_per_besar}): {rupiah(b.harga_besar)} · Kecil: {rupiah(b.harga_kecil)}</div>
            </div>
            <button onClick={() => jual(b, 'besar')}>Jual besar</button>
            <button onClick={() => jual(b, 'kecil')}>Jual kecil</button>
            <button style={{ background: 'var(--danger)', marginLeft: 'auto' }}
              onClick={() => window.confirm('Hapus barang ini?') && kirim(`/api/barang/${b.kode}`, 'DELETE')}>
              Hapus
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}