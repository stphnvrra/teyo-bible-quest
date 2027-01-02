import { forwardRef, type ReactNode } from 'react';
import type { LucideProps } from 'lucide-react';

// Original artwork drawn on a shared 64 × 64 grid. No external image requests.
const ink = '#24304a', gold = '#e8b43c', light = '#ffe5a0', cream = '#fff3ce', bronze = '#aa7026';
const stroke = { stroke: ink, strokeWidth: 2.5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

function Home() {
  return <g {...stroke}>
    <path d="M11 29 32 12 53 29v25H11Z" fill={bronze}/>
    <path d="M14 28 32 15 50 28v22H14Z" fill={cream}/>
    <path d="M5 29 32 7 59 29l-5 5-22-18-22 18Z" fill={gold}/>
    <path d="M26 50V36a6 6 0 0 1 12 0v14Z" fill={bronze}/>
    <path d="M17 34h5v7h-5Zm25 0h5v7h-5Z" fill={light} strokeWidth="1.8"/>
    <path d="M9 52h46" stroke={ink} strokeWidth="3"/>
  </g>;
}
function Logout() {
  return <g {...stroke}>
    <path d="M10 56V24a17 17 0 0 1 34 0v32Z" fill={bronze}/>
    <path d="M14 51V24a13 13 0 0 1 26 0v27Z" fill={light}/>
    <path d="M20 51V24q0-9 8-12l8 5v34Z" fill={gold}/>
    <path d="M26 21v26m6-24v24" stroke={bronze} strokeWidth="1.8"/>
    <circle cx="32" cy="34" r="2" fill={cream} strokeWidth="1.5"/>
    <path d="M38 31h12v-7l11 12-11 11v-7H38Z" fill="#c85a47"/>
    <path d="M8 56h39" stroke={ink} strokeWidth="3"/>
  </g>;
}
function Journal() {
  return <g {...stroke}>
    <path d="M16 9h34v43H16q-7 0-7-7V17q0-8 7-8Z" fill={bronze}/>
    <path d="M17 8h33v39H17q-7 0-7 5V16q0-8 7-8Z" fill={gold}/>
    <path d="M18 47h33v7H17q-5 0-5-4 0-3 6-3Z" fill={cream}/>
    <path d="M19 15v26m5-21h16m-16 7h14m-14 7h10" stroke={bronze} strokeWidth="2"/>
    <path d="M40 8h7v21l-3.5-4-3.5 4Z" fill={light} strokeWidth="1.7"/>
  </g>;
}
function Profile() {
  return <g {...stroke}>
    <path d="M32 5 54 13v18q-2 16-22 28Q12 47 10 31V13Z" fill={bronze}/>
    <path d="M32 5 54 13v15q-2 16-22 27Q12 44 10 28V13Z" fill={gold}/>
    <path d="M32 11 47 17v13q-2 10-15 19-13-9-15-19V17Z" fill={cream}/>
    <circle cx="32" cy="25" r="6" fill={gold}/>
    <path d="M21 38q2-8 11-8t11 8l-11 7Z" fill={gold}/>
  </g>;
}

function Book() {
  return <g {...stroke}>
    <path d="M5 18 29 22 32 24 35 22 59 18 60 48 36 53 32 56 28 53 4 48Z" fill="#405575"/>
    <path d="M7 15 Q20 12 32 21 Q44 12 57 15 L57 44 Q44 41 32 50 Q20 41 7 44Z" fill={gold}/>
    <path d="M8 12 Q21 10 32 19 Q43 10 56 12 L56 40 Q43 38 32 47 Q21 38 8 40Z" fill={cream}/>
    <path d="M32 19V47" fill="none"/>
    <path d="m39 16 5-2v20l-3-3-3 4Z" fill={gold} strokeWidth="1.5"/>
    <path data-detail="true" d="m13 21 12 4m-12 2 12 4m-12 2 12 4m23-14 5-1m-5 8 5-1" fill="none" stroke={bronze} strokeWidth="1.5"/>
  </g>;
}
function Tiles() {
  return <g {...stroke}>
    <path d="m5 19 24-5 5 33-24 5Z" fill={bronze}/>
    <path d="m5 15 24-5 5 33-24 5Z" fill={cream}/>
    <path d="m33 17 24 4-5 33-24-4Z" fill={bronze}/>
    <path d="m34 13 24 4-5 33-24-4Z" fill={light}/>
    <path d="m18 20 5 8-5 8-5-6Z m26 0 5 8-5 8-5-6Z" fill={gold}/>
    <path d="m24 37 13 2" stroke={bronze} strokeWidth="4"/>
  </g>;
}
function Calendar() {
  return <g {...stroke}>
    <rect x="9" y="13" width="46" height="43" rx="5" fill={bronze}/>
    <rect x="9" y="10" width="46" height="42" rx="5" fill={cream}/>
    <path d="M9 20v-5q0-5 5-5h36q5 0 5 5v7H9Z" fill={gold}/>
    <path d="M20 7v9m24-9v9" strokeWidth="4"/>
    <path d="M18 42a14 14 0 0 1 28 0Z" fill={gold}/>
    <path d="M14 43h36m-18-20v4m-13 1 4 4m20-4-4 4" fill="none" stroke={bronze} strokeWidth="2"/>
  </g>;
}
function Scroll() {
  return <g {...stroke}>
    <path d="M15 13h34q8 0 8 8v4H24v20q0 8-8 8H9V22q0-9 6-9Z" fill={cream}/>
    <path d="M15 13q9 0 9 9v3H9v-3q0-9 6-9Z" fill={gold}/>
    <path d="M9 44h35q0 9 8 9H17q-8 0-8-9Z" fill={light}/>
    <path d="m29 21 14 0m-14 7h15m-15 7h10" stroke={bronze} strokeWidth="2"/>
    <path d="M46 14h6v15l-3-3-3 3Z" fill={gold} strokeWidth="1.5"/>
    <path d="M49 31q-10 1-10 11m-5-5 5 6 6-5" fill="none" stroke={bronze} strokeWidth="3"/>
  </g>;
}
function Shield({ state = 'current' }: { state?: 'current' | 'completed' | 'locked' } = {}) {
  return <g {...stroke}>
    <path d="M32 5 54 13v19q-2 17-22 27Q12 49 10 32V13Z" fill={bronze}/>
    <path d="M32 5 54 13v16q-2 16-22 27Q12 45 10 29V13Z" fill={state === 'locked' ? '#b69a70' : gold}/>
    <path d="M32 11 47 17v13q-2 12-15 20-13-8-15-20V17Z" fill="#51627e"/>
    {state === 'completed' ? <path d="m21 30 8 8 15-17" fill="none" stroke={light} strokeWidth="4" /> :
      state === 'locked' ? <><path d="M26 28v-4a6 6 0 0 1 12 0v4" fill="none" stroke={light} strokeWidth="3"/><rect x="23" y="27" width="18" height="14" rx="2" fill={gold}/></> :
      <path d="m32 17 4 9 10 1-8 6 2 10-8-5-8 5 2-10-8-6 10-1Z" fill={light} strokeWidth="1.7"/>}
    <path d="m14 17 10-4" stroke={cream}/>
  </g>;
}
function Lamp() {
  return <g {...stroke}>
    <path d="M35 5q2 8 7 12 5 9-3 14-9 5-13-3-4-7 4-14Z" fill={gold}/>
    <path d="M34 15q-8 9-3 14 6 3 8-4Z" fill={cream} strokeWidth="1.5"/>
    <path d="M44 33q15-7 15 2 0 9-14 9" fill="none" stroke={bronze} strokeWidth="4"/>
    <path d="M8 31q7 6 17 3l23-2q-1 18-20 20Q13 49 8 31Z" fill={bronze}/>
    <path d="M9 30q10 8 22 3l17-2q-2 13-18 15Q16 43 9 30Z" fill={gold}/>
    <path d="m23 51-4 5h23l-5-6" fill={gold}/>
    <path d="m18 37 12 2" stroke={cream}/>
  </g>;
}
function Target() {
  return <g {...stroke}>
    <circle cx="28" cy="35" r="23" fill={bronze}/>
    <circle cx="27" cy="32" r="22" fill={gold}/>
    <circle cx="27" cy="32" r="16" fill={cream}/>
    <circle cx="27" cy="32" r="10" fill={gold}/>
    <circle cx="27" cy="32" r="4" fill={cream}/>
    <path d="m28 31 23-22" stroke={ink} strokeWidth="4"/>
    <path d="m45 15 2-9 5 3 8-2-4 8-8 4Z" fill={gold}/>
  </g>;
}
function Coin() {
  return <g {...stroke}>
    <circle cx="32" cy="34" r="26" fill={bronze}/>
    <circle cx="32" cy="30" r="26" fill={gold}/>
    <circle cx="32" cy="30" r="20" fill={light} stroke={bronze} strokeWidth="2"/>
    <path d="m32 15 4 10 11 5-11 4-4 11-4-11-11-4 11-5Z" fill={gold} stroke={bronze} strokeWidth="1.6"/>
    <path d="M13 22q3-9 12-13" fill="none" stroke={cream} strokeWidth="3"/>
  </g>;
}
function Trophy() {
  return <g {...stroke}>
    <path d="M20 16H9q0 20 17 22m18-22h11q0 20-17 22" fill="none" stroke={bronze} strokeWidth="5"/>
    <path d="M19 10h26l-3 20q-3 9-10 10-8-2-11-10Z" fill={gold}/>
    <path d="m28 38-2 10-7 4h26l-7-4-2-10" fill={gold}/>
    <path d="M16 51h32v6H16Z" fill={bronze}/>
    <path d="M24 15l2 12" stroke={cream} strokeWidth="3"/>
    <path d="M15 49Q5 44 5 31m44 18q10-5 10-18" fill="none" stroke={bronze} strokeWidth="2"/>
    <path d="M8 40q-5-1-5-7 6 1 5 7Zm4 6q-7 0-8-5 6-1 8 5Zm44-6q5-1 5-7-6 1-5 7Zm-4 6q7 0 8-5-6-1-8 5Z" fill={gold} strokeWidth="1.5"/>
  </g>;
}
function Medal({ metal = 'gold' }: { metal?: 'gold' | 'silver' | 'bronze' }) {
  const color = metal === 'silver' ? '#becbd6' : metal === 'bronze' ? '#d18e59' : gold;
  return <g {...stroke}>
    <path d="m13 6 13 1 9 22-11 5Z m25 1 13-1-12 28-11-5Z" fill="#617594"/>
    <circle cx="32" cy="40" r="19" fill={color}/>
    <circle cx="32" cy="40" r="13" fill={cream} stroke={bronze} strokeWidth="2"/>
    <path d="m32 29 3 7 8 3-7 4 2 7-6-4-7 4 2-8-6-3 8-3Z" fill={color} strokeWidth="1.5"/>
  </g>;
}
function Manuscripts() {
  return <g {...stroke}>
    <path d="m7 40 38-6 12 7-38 9Z" fill={bronze}/><path d="m7 35 38-6 12 7-38 9Z" fill={cream}/>
    <path d="m7 25 38-6 12 7-38 9Z" fill={bronze}/><path d="m7 20 38-6 12 7-38 9Z" fill={light}/>
    <path d="m9 11 35-6 12 7-36 9Z" fill={gold}/><path d="m20 21 36-9v6l-36 9Z" fill={cream}/>
  </g>;
}

const art = {
  'home': Home, 'history': Journal, 'profile': Profile, 'logout': Logout,
  'bible-trivia': Book, 'match-pairs': Tiles, 'daily-challenge': Calendar,
  'practice-mistakes': Scroll, 'level': Shield,
  'level-completed': () => <Shield state="completed" />, 'level-locked': () => <Shield state="locked" />,
  'streak': Lamp, 'accuracy': Target,
  'xp': Coin, 'leaderboard': Trophy, 'medal-gold': () => <Medal />,
  'medal-silver': () => <Medal metal="silver" />, 'medal-bronze': () => <Medal metal="bronze" />,
  'scholar': Manuscripts,
} satisfies Record<string, () => ReactNode>;

export type GameIconName = keyof typeof art;

export const GameIcon = forwardRef<SVGSVGElement, LucideProps & { name: GameIconName }>(function GameIcon(
  { name, size = 24, ...props }, ref
) {
  // Use named wrappers below for components expecting the Lucide interface.
  const Drawing = art[name as GameIconName] ?? Book;
  return <svg ref={ref} width={size} height={size} viewBox="0 0 64 64" data-game-icon={name} data-compact={Number(size) <= 20 || undefined}
    aria-hidden="true" focusable="false" {...props}><Drawing /></svg>;
});

function icon(name: GameIconName) {
  const Icon = forwardRef<SVGSVGElement, LucideProps>(function IllustratedIcon(props, ref) {
    return <GameIcon {...props} name={name} ref={ref} />;
  });
  Icon.displayName = 'GameIcon(' + name + ')';
  return Icon;
}

export const BibleEmblem = icon('bible-trivia');
export const HomeGameIcon = icon('home');
export const LogoutEmblem = icon('logout');
export const HistoryGameIcon = icon('history');
export const ProfileGameIcon = icon('profile');
export const MatchingEmblem = icon('match-pairs');
export const DailyEmblem = icon('daily-challenge');
export const ReviewEmblem = icon('practice-mistakes');
export const LevelEmblem = icon('level');
export const CompletedLevelEmblem = icon('level-completed');
export const LockedLevelEmblem = icon('level-locked');
export const StreakEmblem = icon('streak');
export const AccuracyEmblem = icon('accuracy');
export const XpCoin = icon('xp');
export const TrophyEmblem = icon('leaderboard');
export const GoldMedal = icon('medal-gold');
export const SilverMedal = icon('medal-silver');
export const BronzeMedal = icon('medal-bronze');
export const ScholarEmblem = icon('scholar');
