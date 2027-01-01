import { useEffect, useState } from 'react';

const awal = { jenis: 'masuk', nominal: '', keterangan: '' };

export default function Kas() {
  const [kas, setKas] = useState({ saldo: 0, daftar: [] });
  const [form, setForm] = useState(awal);

  const muat = () => fetch('/api/kas').then((r) => r.json()).then(setKas);
  useEffect(() => { muat(); }, []);

  const ubah = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function simpan(e) {
    e.preventDefault();
    const res = await fetch('/api/kas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, nominal: Number(form.nominal) }),
    });
    if (!res.ok) return alert('Data tidak valid');
    setForm(awal);
    muat();
  }

  return (
    <>
      <h1>Kas</h1>
      <h2>Saldo: Rp {kas.saldo.toLocaleString('id-ID')}</h2>
      <form onSubmit={simpan}>
        <select name="jenis" value={form.jenis} onChange={ubah}>
          <option value="masuk">Masuk</option>
          <option value="keluar">Keluar</option>
        </select>
        <input name="nominal" type="number" min="1" placeholder="Nominal" value={form.nominal} onChange={ubah} required />
        <input name="keterangan" placeholder="Keterangan" value={form.keterangan} onChange={ubah} required />
        <button>Simpan</button>
      </form>
      <ul>
        {kas.daftar.map((k) => (
          <li key={k.id}>
            {k.keterangan}: {k.jenis === 'masuk' ? '+' : '-'} Rp {k.nominal.toLocaleString('id-ID')}
          </li>
        ))}
      </ul>
    </>
  );
}