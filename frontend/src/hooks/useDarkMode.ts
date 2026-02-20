/**
 * useDarkMode Hook - BITE AI Platform
 * Simplified hook for accessing dark mode state
 */

import useThemeStore from '../store/themeStore';

export const useDarkMode = () => {
  const { theme, effectiveTheme, setTheme } = useThemeStore();
  
  return {
    // Current theme setting (light, dark, auto)
    theme,
    
    // Actual applied theme (light or dark)
    isDark: effectiveTheme === 'dark',
    isLight: effectiveTheme === 'light',
    
    // Theme setters
    enableDarkMode: () => setTheme('dark'),
    enableLightMode: () => setTheme('light'),
    enableAutoMode: () => setTheme('auto'),
    setTheme,
    
    // Get class helper
    darkClass: (lightClass: string, darkClass: string) => 
      effectiveTheme === 'dark' ? darkClass : lightClass,
  };
};

export default useDarkMode;
