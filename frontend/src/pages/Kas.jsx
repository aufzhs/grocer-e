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

  const rupiah = (n) => 'Rp ' + n.toLocaleString('id-ID');

  // daftar urut dari terbaru, jadi saldo dihitung mundur
  let berjalan = kas.saldo;
  const baris = kas.daftar.map((k) => {
    const saldo = berjalan;
    berjalan -= k.jenis === 'masuk' ? k.nominal : -k.nominal;
    return { ...k, saldo };
  });

  return (
    <>
      <h1>Arus Kas</h1>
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
      <div style={{ overflowX: 'auto' }}>
        <table>
          <thead>
            <tr>
              <th>Tanggal</th><th>Keterangan</th><th>Masuk</th><th>Keluar</th><th>Saldo</th>
            </tr>
          </thead>
          <tbody>
            {baris.map((k) => (
              <tr key={k.id}>
                <td>{new Date(k.waktu.replace(' ', 'T') + 'Z').toLocaleDateString('id-ID')}</td>
                <td>{k.keterangan}</td>
                <td>{k.jenis === 'masuk' ? rupiah(k.nominal) : '-'}</td>
                <td>{k.jenis === 'keluar' ? rupiah(k.nominal) : '-'}</td>
                <td>{rupiah(k.saldo)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}