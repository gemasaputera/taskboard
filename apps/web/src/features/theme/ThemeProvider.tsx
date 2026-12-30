import { THEME_PREFERENCES, type ThemePreference } from '@kanban/shared';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { toast } from 'sonner';
import { useAuth } from '../auth/AuthProvider';

export const THEME_STORAGE_KEY = 'kanban:theme-preference';

type ResolvedTheme = 'light' | 'dark';

interface ThemeContextValue {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setPreference: (preference: ThemePreference) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function isThemePreference(value: string | null): value is ThemePreference {
  return value !== null && (THEME_PREFERENCES as readonly string[]).includes(value);
}

export function readStoredThemePreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : 'system';
  } catch {
    return 'system';
  }
}

export function resolveTheme(preference: ThemePreference): ResolvedTheme {
  if (preference !== 'system') return preference;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyResolvedTheme(resolved: ResolvedTheme): void {
  const root = document.documentElement;
  root.classList.toggle('dark', resolved === 'dark');
  root.style.colorScheme = resolved;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', resolved === 'dark' ? '#0f0f0e' : '#f5f5f3');
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { user, updateThemePreference } = useAuth();
  const [preference, setPreferenceState] = useState<ThemePreference>(readStoredThemePreference);
  const resolvedTheme = resolveTheme(preference);

  // The account is the source of truth. The local value only bridges the gap
  // before the session response arrives (and while signed out on public pages).
  useEffect(() => {
    if (user?.themePreference && user.themePreference !== preference) {
      setPreferenceState(user.themePreference);
    }
  }, [user?.themePreference, preference]);

  useEffect(() => {
    applyResolvedTheme(resolveTheme(preference));

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, preference);
    } catch {
      // Storage can be unavailable in private contexts; the account still has it.
    }

    if (preference !== 'system') return;

    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyResolvedTheme(resolveTheme('system'));
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, [preference]);

  const setPreference = useCallback(
    async (next: ThemePreference) => {
      setPreferenceState(next);

      if (!user) return;

      try {
        await updateThemePreference(next);
      } catch {
        // AuthProvider rolls the user back to the saved value, which re-syncs
        // this state through the effect above.
        toast.error('Could not save your appearance. Please try again.');
      }
    },
    [user, updateThemePreference],
  );

  const value = useMemo(
    () => ({ preference, resolvedTheme, setPreference }),
    [preference, resolvedTheme, setPreference],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return context;
}
