import { BrowserRouter, Routes, Route, NavLink } from 'react-router';
import Beranda from './pages/Beranda';
import Stok from './pages/Stok';
import Kas from './pages/Kas';
import Tagihan from './pages/Tagihan';
import Supplier from './pages/Supplier';

export default function App() {
  return (
    <BrowserRouter>
      <nav style={{ display: 'flex', gap: 16 }}>
        <NavLink to="/">Beranda</NavLink>
        <NavLink to="/kas">Kas</NavLink>
        <NavLink to="/supplier">Supplier</NavLink>
        <NavLink to="/stok">Stok</NavLink>
        <NavLink to="/tagihan">Tagihan</NavLink>
      </nav>

      <Routes>
        <Route path="/" element={<Beranda />} />
        <Route path="/kas" element={<Kas />} />
        <Route path="/supplier" element={<Supplier />} />
        <Route path="/stok" element={<Stok />} />
        <Route path="/tagihan" element={<Tagihan />} />
      </Routes>
    </BrowserRouter>
  );
}