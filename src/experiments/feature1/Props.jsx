// EXPERIMENT · feature 1: the things an action can be done to, drawn so they
// are recognised before they are read (a crane, a reefer, a server…).
// 100×100 viewBox, standing on y = 96, in the scenes' warm palette.

export const OBJECTS = {
  crane: { name: 'Derek pelabuhan', draw: Crane },
  reefer: { name: 'Kontainer pendingin', draw: Reefer },
  server: { name: 'Server & sistem', draw: Server },
  truck: { name: 'Jaringan gudang 3PL', draw: Truck },
  ledger: { name: 'Buku besar', draw: Ledger },
  money: { name: 'Transfer keluar', draw: Money },
  plant: { name: 'Pembangkit gas', draw: Plant },
  gauge: { name: 'Frekuensi jaringan', draw: Gauge },
};

export const isObject = (target) => typeof target === 'string' && OBJECTS[target] != null;

export function ObjectArt({ kind, size = 64, className = '' }) {
  const O = OBJECTS[kind];
  if (!O) return null;
  const D = O.draw;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden style={typeof size === 'number' ? { width: size, height: size } : { width: size, height: 'auto', display: 'block' }}>
      <ellipse cx="50" cy="96" rx="34" ry="4" fill="rgba(0,0,0,0.28)" />
      <D />
    </svg>
  );
}

function Crane() {
  return (
    <g>
      <path d="M30,96 L30,24 M44,96 L44,24" stroke="#c9a23a" strokeWidth="5" />
      <path d="M30,40 L44,30 M30,56 L44,46 M30,72 L44,62 M30,88 L44,78" stroke="#c9a23a" strokeWidth="2.5" />
      <path d="M20,24 L92,24" stroke="#d6ae3f" strokeWidth="6" strokeLinecap="round" />
      <rect x="32" y="12" width="12" height="12" rx="2" fill="#3b4652" />
      <path d="M80,27 L80,58" stroke="#3a3632" strokeWidth="1.6" />
      <rect x="70" y="58" width="20" height="13" rx="1.5" fill="#2f6f7a" stroke="#1c4047" />
      {/* the new operator in the cab */}
      <circle cx="38" cy="17" r="3" fill="#e0b48a" />
    </g>
  );
}

function Reefer() {
  return (
    <g>
      <rect x="12" y="46" width="76" height="48" rx="3" fill="#e8ebee" stroke="#9aa3ab" strokeWidth="2" />
      {[24, 36, 48, 60, 72].map((x) => (
        <path key={x} d={`M${x},50 L${x},90`} stroke="#c3cad0" strokeWidth="2" />
      ))}
      <rect x="16" y="52" width="16" height="14" rx="2" fill="#3b4652" />
      <path d="M24,55 L24,63 M20,59 L28,59 M21,56 L27,62 M27,56 L21,62" stroke="#8fe1ff" strokeWidth="1.4" />
      {/* medicine cross */}
      <rect x="56" y="58" width="22" height="22" rx="3" fill="#d9483b" />
      <path d="M67,62 L67,76 M60,69 L74,69" stroke="#fff" strokeWidth="4" />
      <path d="M40,36 C44,30 50,30 54,36" stroke="#8fe1ff" strokeWidth="2" fill="none" opacity="0.8" />
    </g>
  );
}

function Server() {
  return (
    <g>
      <rect x="28" y="20" width="44" height="76" rx="4" fill="#232a33" stroke="#3d4a59" strokeWidth="2" />
      {[30, 48, 66].map((y) => (
        <g key={y}>
          <rect x="33" y={y} width="34" height="13" rx="2" fill="#2f3945" />
          <circle cx="39" cy={y + 6.5} r="2" fill={y === 48 ? '#ff6a3d' : '#62ffb6'} />
          <path d={`M46,${y + 6.5} L62,${y + 6.5}`} stroke="#58687a" strokeWidth="2" />
        </g>
      ))}
      <path d="M78,30 l6,-6 M80,40 l8,0 M78,50 l6,6" stroke="#ffc94d" strokeWidth="2.5" strokeLinecap="round" />
    </g>
  );
}

function Truck() {
  return (
    <g>
      <rect x="8" y="44" width="56" height="40" rx="3" fill="#7d5ac9" />
      <path d="M18,56 L54,56 M18,66 L46,66" stroke="#c9b6f5" strokeWidth="3" />
      <path d="M64,56 L80,56 L92,70 L92,84 L64,84 Z" fill="#9b7be0" />
      <rect x="70" y="60" width="10" height="10" fill="#cfe6ff" />
      <circle cx="26" cy="88" r="7" fill="#1d1a17" />
      <circle cx="78" cy="88" r="7" fill="#1d1a17" />
      <circle cx="26" cy="88" r="2.5" fill="#888" />
      <circle cx="78" cy="88" r="2.5" fill="#888" />
    </g>
  );
}

function Ledger() {
  return (
    <g>
      <path d="M14,34 L50,28 L50,90 L14,94 Z" fill="#f1e8d6" stroke="#8a7a62" strokeWidth="2" />
      <path d="M86,34 L50,28 L50,90 L86,94 Z" fill="#f6efe1" stroke="#8a7a62" strokeWidth="2" />
      {[44, 54, 64, 74].map((y) => (
        <path key={y} d={`M20,${y} L44,${y - 3} M56,${y - 3} L80,${y}`} stroke="#b5a68c" strokeWidth="2" />
      ))}
      {/* the gap that does not add up */}
      <rect x="58" y="58" width="20" height="9" rx="2" fill="none" stroke="#d9483b" strokeWidth="2.5" />
      <circle cx="70" cy="20" r="10" fill="none" stroke="#b9e86a" strokeWidth="3" />
      <path d="M77,27 L86,36" stroke="#b9e86a" strokeWidth="4" strokeLinecap="round" />
    </g>
  );
}

function Money() {
  return (
    <g>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${12 + i * 6} ${70 - i * 12})`}>
          <rect width="62" height="24" rx="3" fill="#5f9e6e" stroke="#2f5e3a" strokeWidth="1.5" />
          <circle cx="31" cy="12" r="6" fill="#86c495" />
        </g>
      ))}
      {/* a hand that stops it */}
      <path d="M78,24 L94,24 L94,48 L78,48 Z" fill="#ff8f6b" opacity="0.18" />
      <path d="M86,22 L86,50 M74,36 L98,36" stroke="#ff6a3d" strokeWidth="5" strokeLinecap="round" transform="rotate(45 86 36)" />
    </g>
  );
}

function Plant() {
  return (
    <g>
      <rect x="14" y="50" width="54" height="46" fill="#4b5560" />
      <rect x="20" y="58" width="10" height="10" fill="#ffd27d" />
      <rect x="36" y="58" width="10" height="10" fill="#ffd27d" />
      <rect x="52" y="58" width="10" height="10" fill="#3b444d" />
      <rect x="70" y="26" width="12" height="70" fill="#5c6670" />
      <rect x="70" y="26" width="12" height="6" fill="#d9483b" />
      <path d="M76,20 C70,12 80,8 76,2" stroke="#b9c2cc" strokeWidth="5" fill="none" opacity="0.6" strokeLinecap="round" />
      <path d="M36,40 L30,50 L38,50 L32,62" stroke="#ffc94d" strokeWidth="3" fill="none" strokeLinejoin="round" />
    </g>
  );
}

function Gauge() {
  return (
    <g>
      <rect x="22" y="70" width="56" height="26" rx="3" fill="#2a3036" />
      <path d="M14,70 A36,36 0 0 1 86,70" fill="#1d2226" stroke="#3d464e" strokeWidth="3" />
      <path d="M22,70 A28,28 0 0 1 36,46" stroke="#ff6a3d" strokeWidth="6" fill="none" />
      <path d="M38,45 A28,28 0 0 1 62,45" stroke="#62ffb6" strokeWidth="6" fill="none" />
      <path d="M64,46 A28,28 0 0 1 78,70" stroke="#ff6a3d" strokeWidth="6" fill="none" />
      <path d="M50,70 L40,48" stroke="#ede8dd" strokeWidth="3" strokeLinecap="round" />
      <circle cx="50" cy="70" r="4" fill="#ede8dd" />
      <text x="50" y="88" textAnchor="middle" fontSize="11" fontFamily="monospace" fill="#62ffb6">
        49,8
      </text>
    </g>
  );
}
