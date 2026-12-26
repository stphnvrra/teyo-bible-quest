export function ResultsArtwork({ passed }: { passed: boolean }) {
  return <svg viewBox="0 0 260 210" className="results-art" aria-hidden="true">
    <defs>
      <radialGradient id="qr-sun"><stop stopColor="#fff7ce"/><stop offset="1" stopColor="#f2d172" stopOpacity=".1"/></radialGradient>
      <linearGradient id="qr-pages" x2=".2" y2="1"><stop stopColor="#fff9dd"/><stop offset="1" stopColor="#e7c47a"/></linearGradient>
      <linearGradient id="qr-metal" x2=".8" y2="1"><stop stopColor="#f8d77c"/><stop offset=".5" stopColor="#b78017"/><stop offset="1" stopColor="#e6b849"/></linearGradient>
    </defs>
    <circle cx="130" cy="99" r="95" fill="url(#qr-sun)"/>
    <g fill="none" stroke="#aa7d24" strokeWidth="1.2" opacity=".48">
      <circle cx="130" cy="99" r="75" strokeDasharray="2 5"/>
      <path d="M130 5v13m-48 0 6 12m90-12-6 12M45 43l12 9m157-9-12 9M29 83l14 3m188-3-14 3"/>
    </g>
    {passed && <g stroke="#98701e" strokeWidth="1.4" fill="url(#qr-metal)">
      <path d="M38 105q-5 51 47 73M222 105q5 51-47 73" fill="none" strokeWidth="3"/>
      {[0,1,2,3].map(i => <g key={i} transform={`translate(${38+i*8} ${111+i*15})`}><path d="M0 0q-14-2-14-13Q-2-12 0 0m0 0q9-3 10-15Q0-10 0 0"/></g>)}
      {[0,1,2,3].map(i => <g key={i} transform={`translate(${222-i*8} ${111+i*15}) scale(-1 1)`}><path d="M0 0q-14-2-14-13Q-2-12 0 0m0 0q9-3 10-15Q0-10 0 0"/></g>)}
    </g>}
    <ellipse cx="130" cy="173" rx="87" ry="12" fill="#987124" opacity=".2"/>
    <g stroke="#755027" strokeWidth="2.5" strokeLinejoin="round">
      <path d="M42 82q40-15 87 8 46-23 89-8l8 70q-49-13-96 12-45-24-96-12z" fill="#9c6528"/>
      <path d="M39 144q47-13 91 12 43-24 92-12l-3-10q-47-10-89 14-44-24-89-14z" fill="#d9a944"/>
      <path d="M43 75q44-11 87 13 42-24 87-13l4 63q-47-12-91 15-44-27-91-15z" fill="url(#qr-pages)"/>
      <path d="M130 88v65M48 132q39-9 74 12m17 0q37-21 75-12" fill="none"/>
      <g stroke="#a37d42" strokeWidth="1.4" fill="none" opacity=".8">
        <path d="M53 88q32-6 65 11m-66-2q32-6 65 11m-66-2q32-6 64 11m-65-2q32-6 63 11"/>
        <path d="M142 99q32-17 65-11m-65 20q32-17 66-11m-65 20q33-17 66-11m-64 20q32-17 63-11"/>
      </g>
      <path d="m174 83 12-3 4 67-8-5-5 8z" fill="url(#qr-metal)"/>
      <path d="m180 91 3 40" stroke="#f8e0a0" strokeWidth="1.5"/>
    </g>
    {passed && <g transform="translate(130 52)" stroke="#8e621c" strokeWidth="1.6">
      <path d="m-10 12-5 21 15-8 14 8-4-21" fill="#bb8425"/>
      <path d="m0-20 6 4 7 1 3 7 4 6-3 7-1 7-8 3-8 5-7-4-8-2-2-7-4-7 4-7 2-7 8-2z" fill="url(#qr-metal)"/>
      <path d="m0-12 3 8 9 2-7 5 2 9-7-5-8 5 3-9-7-5 9-2z" fill="#fff0b5"/>
    </g>}
  </svg>;
}
