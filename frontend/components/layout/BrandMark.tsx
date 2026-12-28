export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`brand-mark ${className}`.trim()}
      viewBox="0 0 72 72"
      width="42"
      height="42"
      aria-hidden="true"
      focusable="false"
    >
      <circle className="brand-mark-aura" cx="36" cy="38" r="32" fill="#d9f8e8" />
      <g className="brand-part-books" stroke="#0d5e32" strokeWidth="2.2" strokeLinejoin="round">
        <path fill="#168b4a" d="M42 51h21v7H42z" />
        <path fill="#f8fffb" d="M44 52h15M44 55h13" stroke="#78a991" strokeLinecap="round" />
        <path fill="#11783e" d="M40 58h23v7H40z" />
        <path fill="#f8fffb" d="M43 60h15M43 63h13" stroke="#78a991" strokeLinecap="round" />
      </g>
      <g className="brand-part-person" stroke="#102234" strokeWidth="2.4" strokeLinejoin="round">
        <path fill="#159553" d="M19 47c2-8 8-12 17-12s15 4 17 12v5H19z" />
        <path fill="#ffd49e" d="M29 31h14v9c-3 4-11 4-14 0z" />
        <path fill="#ffd49e" d="M23 25c0-9 5-15 13-15s13 6 13 15-5 15-13 15-13-6-13-15" />
        <path fill="#193b59" d="M23 25c-1-9 5-16 14-16 7 0 12 4 14 10-4-2-8-3-11-1-4 2-8 1-11-1-1 4-3 6-6 8z" />
        <path fill="none" stroke="#102234" strokeWidth="2" d="M32 30c2 2 5 2 7 0" strokeLinecap="round" />
      </g>
      <g className="brand-part-glasses" fill="#e9f7ff" stroke="#102234" strokeWidth="2.5">
        <rect x="25" y="23" width="10" height="8" rx="3" />
        <rect x="38" y="23" width="10" height="8" rx="3" />
        <path d="M35 27h3M25 26l-3-1M48 26l3-1" fill="none" strokeLinecap="round" />
      </g>
      <g className="brand-part-cap" stroke="#102234" strokeWidth="2" strokeLinejoin="round">
        <path fill="#087b3b" d="m18 13 18-7 18 7-18 7z" />
        <path fill="#149453" d="M24 16v5c7 5 17 5 24 0v-5l-12 5z" />
        <path d="M54 13v9" fill="none" stroke="#f1b82d" strokeLinecap="round" />
        <circle cx="54" cy="24" r="2" fill="#f1b82d" stroke="none" />
      </g>
      <g className="brand-part-laptop" stroke="#102234" strokeWidth="2.4" strokeLinejoin="round">
        <rect x="13" y="40" width="42" height="23" rx="4" fill="#f8fbff" />
        <path d="M9 63h50l-3 4H13z" fill="#d9e6f2" />
        <path className="brand-part-check" d="m27 53 6 6 13-14" fill="none" stroke="#149453" strokeWidth="3.5" strokeLinecap="round" />
      </g>
      <g className="brand-part-code" stroke="#fff" strokeWidth="2.1" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="15" cy="48" r="9" fill="#087b3b" stroke="#102234" />
        <path d="m14 45-3 3 3 3m3-6 3 3-3 3" />
      </g>
    </svg>
  );
}
