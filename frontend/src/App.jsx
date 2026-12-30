import { useEffect, useState } from 'react';

export default function App() {
  const [barang, setBarang] = useState([]);

  useEffect(() => {
    fetch('/api/barang')
      .then((res) => res.json())
      .then(setBarang);
  }, []);

  return (
    <div>
      <h1>Stok Barang</h1>
      <ul>
        {barang.map((b) => (
          <li key={b.id}>{b.nama}: {b.stok}</li>
        ))}
      </ul>
    </div>
  );
}