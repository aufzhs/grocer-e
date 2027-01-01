import { useEffect, useState } from 'react';

export default function App() {
  const [barang, setBarang] = useState([]);
  const [nama, setNama] = useState('');
  const [stok, setStok] = useState('');
  const [pesan, setPesan] = useState('');

  useEffect(() => {
    fetch('/api/barang')
      .then((res) => res.json())
      .then(setBarang);
  }, []);

  async function tambah(e) {
    e.preventDefault(); // cegah halaman reload

    const res = await fetch('/api/barang', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nama, stok: Number(stok) }),
    });
    const data = await res.json();

    if (!res.ok) return setPesan(data.pesan);

    setBarang([...barang, data]);
    setNama('');
    setStok('');
    setPesan('');
  }

  async function jual(id) {
  const res = await fetch(`/api/barang/${id}/jual`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jumlah: 1 }),
  });
  const data = await res.json();

  if (!res.ok) return setPesan(data.pesan);

  setBarang(barang.map((b) => (b.id === id ? data : b)));
  setPesan('');
}

async function restok(id) {
  const input = window.prompt('Tambah stok berapa?');
  if (input === null) return;

  const res = await fetch(`/api/barang/${id}/restok`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jumlah: Number(input) }),
  });
  const data = await res.json();

  if (!res.ok) return setPesan(data.pesan);

  setBarang(barang.map((b) => (b.id === id ? data : b)));
  setPesan('');
}

async function hapus(id) {
  if (!window.confirm('Yakin hapus barang ini?')) return;

  const res = await fetch(`/api/barang/${id}`, { method: 'DELETE' });
  const data = await res.json();

  if (!res.ok) return setPesan(data.pesan);

  setBarang(barang.filter((b) => b.id !== id));
  setPesan('');
}

  return (
    <div>
      <h1>Stok Barang</h1>

      <form onSubmit={tambah}>
        <input
          placeholder="Nama barang"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          required
        />
        <input
          type="number"
          min="0"
          placeholder="Stok"
          value={stok}
          onChange={(e) => setStok(e.target.value)}
          required
        />
        <button>Tambah</button>
      </form>
      {pesan && <p>{pesan}</p>}

      <ul>
        {barang.map((b) => (
          <li key={b.id}>
            {b.nama}: {b.stok}{' '}
            <button onClick={() => jual(b.id)} disabled={b.stok === 0}>Jual 1</button>
            <button onClick={() => restok(b.id)}>+ Stok</button>
            <button onClick={() => hapus(b.id)}>Hapus</button>
          </li>
        ))}
      </ul>
    </div>
  );
}