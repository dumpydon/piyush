// Drawn in CSS pixels: the connector starts 20 px above the button center.
// The socket, wires and glass rotate together with the final rope segment.
export function Bulb() {
  return (
    <svg className="bulb" viewBox="0 0 44 44" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="cap" x2="1" y2="0">
          <stop stopColor="#34241d" />
          <stop offset=".17" stopColor="#a37240" />
          <stop offset=".37" stopColor="#ffedb7" />
          <stop offset=".55" stopColor="#d1a262" />
          <stop offset=".84" stopColor="#62442e" />
          <stop offset="1" stopColor="#a67840" />
        </linearGradient>
        <radialGradient id="lamp-glass" cx=".48" cy=".57" r=".59">
          <stop stopColor="var(--glass-core)" />
          <stop offset=".55" stopColor="var(--glass-wall)" />
          <stop offset=".83" stopColor="var(--glass-edge)" />
          <stop offset="1" stopColor="var(--glass-rim)" />
        </radialGradient>
        <linearGradient id="glass-sheen" x1=".1" y1=".1" x2=".75" y2="1">
          <stop stopColor="white" stopOpacity=".96" />
          <stop offset=".48" stopColor="white" stopOpacity=".15" />
          <stop offset="1" stopColor="white" stopOpacity=".78" />
        </linearGradient>
      </defs>
      <path
        d="M16.8 10h10.4c0 7.3 7.6 8.6 7.6 16.1 0 7.1-5.8 12.7-12.8 12.7S9.2 33.2 9.2 26.1c0-7.5 7.6-8.8 7.6-16.1Z"
        fill="url(#lamp-glass)" stroke="var(--glass-stroke)" strokeWidth=".9"
      />
      <path d="M20.7 11v6l-3.5 9.4M23.3 11v6l3.5 9.4" fill="none" stroke="var(--wire)" strokeWidth=".9" />
      <path
        d="m17.2 26.4 1.6-2 1.6 2.7 1.6-2.7 1.6 2.7 1.6-2.7 1.6 2"
        fill="none" className="filament" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"
      />
      <path d="M14 20.6c-1.6 1.7-2.4 4.2-2.1 6.5m.8 2.9.8 1.5M17 35c2.1 1.3 4.1 1.4 5.8 1.2" fill="none" stroke="url(#glass-sheen)" strokeLinecap="round" strokeWidth="1.5" />
      <path d="M28.5 18.7c2.5 2.8 3.9 4.7 3.6 8.1" fill="none" stroke="#fff" strokeWidth=".9" strokeLinecap="round" opacity=".66" />
      <rect x="19.2" y="1.6" width="5.6" height="4" rx="1.8" fill="url(#cap)" />
      <rect x="16.8" y="4" width="10.4" height="8" rx="2.1" fill="url(#cap)" stroke="#372010" strokeOpacity=".5" strokeWidth=".6" />
      <path d="m16.8 7 10.4-1.2m-10.4 3.5 10.4-1.2m-10.4 3.5 10.4-1.2" stroke="#493022" strokeOpacity=".85" strokeWidth=".98" strokeLinecap="round" />
      <path d="M17.4 6.1 26 5.2m-8.6 3.3 9.3-1.2m-9.4 3.3 9.3-1" stroke="#fff4c9" strokeOpacity=".68" strokeWidth=".55" strokeLinecap="round" />
    </svg>
  );
}
