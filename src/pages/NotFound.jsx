import { Link } from 'react-router-dom';
import { SitePage } from '../experience/SiteHeader';

export default function NotFound() {
  return (
    <SitePage narrow>
      <h1 className="xs-h1">Halaman ini tidak ada</h1>
      <p className="xs-lead">Alamatnya mungkin salah ketik atau sudah dipindah.</p>
      <Link className="xp-btn xp-btn-solid xs-next" to="/realms">
        Lihat semua realm
      </Link>
    </SitePage>
  );
}
