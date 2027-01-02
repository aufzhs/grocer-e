import { useEffect, useState } from 'react';

const awal = { nama: '', kontak: '', alamat: '' };
const label = { nama: 'Nama supplier', kontak: 'Nomor kontak', alamat: 'Alamat' };

export default function Supplier() {
  const [daftar, setDaftar] = useState([]);
  const [form, setForm] = useState(awal);
  const [pesan, setPesan] = useState('');

  const muat = () => fetch('/api/supplier').then((r) => r.json()).then(setDaftar);
  useEffect(() => { muat(); }, []);

  async function simpan(e) {
    e.preventDefault();
    const res = await fetch('/api/supplier', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) return setPesan(data.pesan);
    setPesan('');
    setForm(awal);
    muat();
  }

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

  return (
    <>
      <h1>Supplier</h1>
      <form onSubmit={simpan}>
        {Object.keys(awal).map((k) => (
          <input key={k} placeholder={label[k]} value={form[k]} required
            type={k === 'kontak' ? 'tel' : 'text'}
            onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
        ))}
        <button>Simpan</button>
      </form>
      {pesan && <p>{pesan}</p>}
      <ul>
        {daftar.map((s) => (
            <li key={s.id}>
                <strong>{s.nama}</strong> · {s.kontak} · {s.alamat}
                <button style={{ background: 'var(--danger)', marginLeft: 'auto' }}
                onClick={() => window.confirm('Hapus Mitra?') && kirim(`/api/supplier/${s.id}`, 'DELETE')}>
                Hapus
                </button>
            </li>
        ))}
      </ul>
    </>
  );
}