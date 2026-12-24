import { Link } from 'react-router-dom';

export default function Calibration() {
  return (
    <main className="mx-auto max-w-xl space-y-4 p-8">
      <h1 className="text-2xl font-semibold">Profil awal</h1>
      <p>
        Kalibrasi profil belum tersedia. Anda dapat kembali ke beranda atau
        membuka realms yang tersedia.
      </p>
      <div className="flex gap-4">
        <Link to="/">Beranda</Link>
        <Link to="/realms">Buka realms</Link>
      </div>
    </main>
  );
}
