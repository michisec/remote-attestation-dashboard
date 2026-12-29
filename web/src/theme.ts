export type Theme = 'system' | 'light' | 'dark';

const KEY = 'theme';
const system = window.matchMedia('(prefers-color-scheme: dark)');
export const theme = () => (localStorage.getItem(KEY) as Theme | null) ?? 'system';

export function applyTheme(next?: Theme) {
  if (next) localStorage.setItem(KEY, next);
  const t = theme();
  document.documentElement.classList.toggle('dark', t === 'dark' || (t === 'system' && system.matches));
}
system.addEventListener('change', () => applyTheme());
