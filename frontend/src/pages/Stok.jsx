import { useEffect, useState } from 'react';

const label = {
  nama: 'Nama barang', kategori: 'Kategori', supplier: 'Supplier',
  pak_per_dus: 'Jumlah pak per dus', isi_pak: 'Isi per pak', 
  harga_dus: 'Harga jual per dus', harga_pak: 'Harga jual per pak', harga_utama: 'Harga jual satuan',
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
      <form className="form-grid" onSubmit={tambah}>
        {Object.keys(awal).map((k) => (
          <label key={k} className={k}>
            {label[k]}
            {k === 'supplier' ? (
              <select value={form[k]} required
                onChange={(e) => setForm({ ...form, [k]: e.target.value })}>
                <option value="">Pilih supplier</option>
                {supplier.map((s) => <option key={s.id} value={s.nama}>{s.nama}</option>)}
              </select>
            ) : (
              <input value={form[k]} required min="1"
                type={teks.includes(k) ? 'text' : 'number'}
                onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
            )}
          </label>
        ))}
        <button>Tambah barang</button>
      </form>
      {pesan && <p>{pesan}</p>}

      <ul>
        {barang.map((b) => (
          <li key={b.kode}>
            <div style={{ width: '100%' }}>
              <strong>{b.kode} - {b.nama}</strong>
              <div>{b.kategori} · {b.supplier}</div>
              <div>
                Stok: {Math.floor(b.stok / b.isi_dus)} dus + {Math.floor((b.stok % b.isi_dus) / b.isi_pak)} pak + {(b.stok % b.isi_dus) % b.isi_pak} satuan (total {b.stok})
              </div>
              <div>Dus: {rupiah(b.harga_dus)} · Pak: {rupiah(b.harga_pak)} · Satuan: {rupiah(b.harga_utama)}</div>
            </div>
            <button onClick={() => jual(b, 'dus')}>Jual dus</button>
            <button onClick={() => jual(b, 'pak')}>Jual pak</button>
            <button onClick={() => jual(b, 'utama')}>Jual satuan</button>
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