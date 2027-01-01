import { useEffect, useState } from 'react';

const rupiah = (n) => 'Rp ' + n.toLocaleString('id-ID');

export default function Beranda() {
  const [saldo, setSaldo] = useState(0);
  const [tagihan, setTagihan] = useState([]);

  useEffect(() => {
    fetch('/api/kas').then((r) => r.json()).then((d) => setSaldo(d.saldo));
    fetch('/api/faktur').then((r) => r.json())
      .then((d) => setTagihan(d.filter((f) => !f.lunas)));
  }, []);

  return (
    <>
      <h1>Beranda</h1>
      <h2>Saldo: {rupiah(saldo)}</h2>
      <h2>Tagihan belum lunas</h2>
      {tagihan.length === 0 && <div>Tidak ada tagihan.</div>}
      <ul>
        {tagihan.map((f) => (
          <li key={f.id}>{f.supplier}: {rupiah(f.total)} (tempo {f.jatuh_tempo})</li>
        ))}
      </ul>
    </>
  );
}