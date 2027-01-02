import { useEffect, useState } from 'react';

const barisKosong = { kode: '', satuan: 'dus', jumlah: '', harga_beli: '' };
const rupiah = (n) => 'Rp ' + n.toLocaleString('id-ID');

function Rincian({ id }) {
  const [items, setItems] = useState(null);

  function buka(e) {
    if (e.target.open && !items) {
      fetch(`/api/faktur/${id}/items`).then((r) => r.json()).then(setItems);
    }
  }

  return (
    <details onToggle={buka} style={{ width: '100%' }}>
      <summary style={{ cursor: 'pointer' }}>Rincian</summary>
      {items?.map((i) => (
        <div key={i.id}>
          {i.kode} {i.nama_barang}: {i.jumlah} {i.satuan} × {rupiah(i.harga_beli)} = {rupiah(i.jumlah * i.harga_beli)}
        </div>
      ))}
    </details>
  );
}

export default function Tagihan() {
  const [barang, setBarang] = useState([]);
  const [daftar, setDaftar] = useState([]);
  const [daftarSupplier, setDaftarSupplier] = useState([]);
  const [supplier, setSupplier] = useState('');
  const [tempo, setTempo] = useState('');
  const [items, setItems] = useState([barisKosong]);

  const muat = () => fetch('/api/faktur').then((r) => r.json()).then(setDaftar);

  useEffect(() => {
    fetch('/api/barang').then((r) => r.json()).then(setBarang);
    fetch('/api/supplier').then((r) => r.json()).then(setDaftarSupplier);
    muat();
  }, []);

  const ubahItem = (index, kunci, nilai) =>
    setItems(items.map((it, i) => (i === index ? { ...it, [kunci]: nilai } : it)));

  async function simpan(e) {
    e.preventDefault();
    const res = await fetch('/api/faktur', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        supplier,
        jatuh_tempo: tempo,
        items: items.map((i) => ({
          kode: i.kode,
          satuan: i.satuan,
          jumlah: Number(i.jumlah),
          harga_beli: Number(i.harga_beli),
        })),
      }),
    });
    if (!res.ok) return alert('Data faktur tidak valid');
    setSupplier('');
    setTempo('');
    setItems([barisKosong]);
    muat();
  }

  async function bayar(f) {
    if (!window.confirm(`Bayar ${rupiah(f.total)} ke ${f.supplier}?`)) return;
    const res = await fetch(`/api/faktur/${f.id}/bayar`, { method: 'POST' });
    if (!res.ok) alert('Gagal membayar');
    muat();
  }

  return (
    <>
      <h1>Tagihan Supplier</h1>
      <form onSubmit={simpan}>
        <select value={supplier} required
          onChange={(e) => { setSupplier(e.target.value); setItems([barisKosong]); }}>
          <option value="">Pilih supplier</option>
          {daftarSupplier.map((s) => <option key={s.id} value={s.nama}>{s.nama}</option>)}
        </select>
        <label>Jatuh tempo{' '}
          <input type="date" value={tempo} onChange={(e) => setTempo(e.target.value)} required />
        </label>

        {items.map((it, i) => (
          <div key={i} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, width: '100%' }}>
            <select value={it.kode} onChange={(e) => ubahItem(i, 'kode', e.target.value)} required>
              <option value="">Pilih barang</option>
              {barang.filter((b) => b.supplier === supplier).map((b) => <option key={b.kode} value={b.kode}>{b.kode} - {b.nama}</option>)}
            </select>
            <select value={it.satuan} onChange={(e) => ubahItem(i, 'satuan', e.target.value)}>
              <option value="dus">Dus</option>
              <option value="pak">Pak</option>
              <option value="utama">Kemasan utama</option>
            </select>
            <input type="number" min="1" placeholder="Jumlah" value={it.jumlah}
              onChange={(e) => ubahItem(i, 'jumlah', e.target.value)} required />
            <input type="number" min="1" placeholder="Harga beli" value={it.harga_beli}
              onChange={(e) => ubahItem(i, 'harga_beli', e.target.value)} required />
          </div>
        ))}

        <button type="button" onClick={() => setItems([...items, barisKosong])}>+ Barang</button>
        <button>Simpan faktur</button>
      </form>

      <ul>
        {daftar.map((f) => (
          <li key={f.id}>
            {f.supplier}: {rupiah(f.total)} (tempo {f.jatuh_tempo})
            {f.lunas ? <strong>Lunas</strong> : <button onClick={() => bayar(f)}>Bayar</button>}
            <Rincian id={f.id} />
          </li>
        ))}
      </ul>
    </>
  );
}