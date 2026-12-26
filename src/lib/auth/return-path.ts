const allowed = new Set(['/quiz', '/matching', '/daily', '/leaderboard', '/dashboard', '/achievements', '/history', '/settings', '/levels']);

export function safeReturnPath(value: string | null | undefined, fallback = '/dashboard') {
  if (!value || !value.startsWith('/') || value.startsWith('//') || /[\\\u0000-\u001f\u007f]/.test(value)) return fallback;
  try {
    const url = new URL(value, 'https://internal.invalid');
    if (url.origin !== 'https://internal.invalid' || !allowed.has(url.pathname)) return fallback;
    return url.pathname + url.search;
  } catch { return fallback; }
}

export function authHref(route: '/login' | '/register', destination: string) {
  return route + '?redirect=' + encodeURIComponent(safeReturnPath(destination));
}
