// Original vector illustrations for compact, scalable landing-page details.
export function StepIllustration({ step }: { step: number }) {
  return <svg viewBox="0 0 100 82" aria-hidden="true">
    <path d="M12 68h76" stroke="#c18d2d" strokeWidth="1.5" />
    {step === 0 ? <>
      <path d="M25 13h46l7 6v46H25Z" fill="#a87508" stroke="#704719" strokeWidth="2" />
      <path d="M21 10h46l7 6v46H21Z" fill="#f8e3a9" stroke="#704719" strokeWidth="2" />
      <path d="M29 11v50M36 49h26m-26 5h20" stroke="#a87508" strokeWidth="2" />
      <circle cx="50" cy="28" r="7" fill="#d09a39" stroke="#704719" strokeWidth="1.5" />
      <path d="M38 43c1-9 23-9 24 0Z" fill="#c08b2c" stroke="#704719" strokeWidth="1.5" />
    </> : step === 1 ? <>
      <path d="M12 26c16-5 27-2 38 5 12-7 24-10 38-5v34c-16-3-27-2-38 5-13-7-24-8-38-5Z" fill="#a87508" stroke="#704719" strokeWidth="2" />
      <path d="M15 20c13-4 24-1 35 6 12-7 24-10 35-6v35c-14-3-25-1-35 6-11-7-22-9-35-6Z" fill="#fff0c4" stroke="#704719" strokeWidth="2" />
      <path d="M50 27v33M22 29l20 5m-20 3 20 5m-20 3 20 5m16-16 20-5m-20 13 20-5m-20 13 20-5" stroke="#b8883c" strokeWidth="1.7" />
      <path d="M62 22v19l5-4 5 2V20" fill="#c48619" stroke="#855316" />
    </> : <>
      <path d="m35 12 18 2 5 15-13 10-16-7Z" fill="#d2a146" stroke="#80500e" strokeWidth="2" />
      <circle cx="55" cy="43" r="22" fill="#ae7410" stroke="#704719" strokeWidth="2" />
      <circle cx="55" cy="39" r="22" fill="#f4cd65" stroke="#704719" strokeWidth="2" />
      <circle cx="55" cy="39" r="16" fill="#ffe6a0" stroke="#b17a19" />
      <path d="m55 25 3 10 11 4-11 4-3 11-4-11-10-4 10-4Z" fill="#a87508" />
    </>}
  </svg>;
}

export function LevelEmblem({ level, unlocked }: { level: number; unlocked: boolean }) {
  return <svg viewBox="0 0 44 48" aria-hidden="true" className={unlocked ? '' : 'locked'}>
    <path d="m22 2 17 6v17c0 9-9 16-17 20C14 41 5 34 5 25V8Z" fill={unlocked ? '#e9b83e' : '#e4d8bd'} stroke="#9c6b17" strokeWidth="2" />
    <path d="m22 7 12 5v13c0 6-6 12-12 15-6-3-12-9-12-15V12Z" fill="#fff1c3" stroke="#b38430" />
    <text x="22" y="29" textAnchor="middle" fill="#68430b" fontSize="17" fontWeight="800">{level}</text>
  </svg>;
}
