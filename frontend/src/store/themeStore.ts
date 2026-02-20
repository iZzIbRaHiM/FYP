import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Theme = 'light' | 'dark' | 'auto';

interface ThemeState {
  theme: Theme;
  effectiveTheme: 'light' | 'dark';
  setTheme: (theme: Theme) => void;
  initializeTheme: () => void;
}

const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      effectiveTheme: 'light',

      setTheme: (theme: Theme) => {
        set({ theme });
        get().initializeTheme();
      },

      initializeTheme: () => {
        const { theme } = get();
        let effectiveTheme: 'light' | 'dark' = 'light';

        if (theme === 'auto') {
          // Check system preference
          effectiveTheme = window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'dark'
            : 'light';
        } else {
          effectiveTheme = theme;
        }

        // Update HTML class
        if (effectiveTheme === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }

        set({ effectiveTheme });
      },
    }),
    {
      name: 'bite-ai-theme',
    }
  )
);

// Listen for system theme changes when in auto mode
if (typeof window !== 'undefined') {
  window
    .matchMedia('(prefers-color-scheme: dark)')
    .addEventListener('change', (e) => {
      const store = useThemeStore.getState();
      if (store.theme === 'auto') {
        store.initializeTheme();
      }
    });
}

export default useThemeStore;
