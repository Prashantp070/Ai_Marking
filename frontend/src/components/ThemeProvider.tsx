import React, { createContext, ReactNode, useEffect } from 'react';

// Define palette tokens
export const theme = {
  colors: {
    background: '#060606',
    card: '#101010',
    accentBlue: '#00f0ff',
    accentPurple: '#8a2be2',
    accentCyan: '#00ffff',
    text: '#ffffff',
    secondaryGray: '#8c8c8c',
  },
  fonts: {
    sans: 'Space Grotesk, Inter, sans-serif',
  },
};

export const ThemeContext = createContext(theme);

interface ThemeProviderProps {
  children: ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  // Inject CSS variables on mount
  useEffect(() => {
    const root = document.documentElement;
    const { colors, fonts } = theme;
    Object.entries(colors).forEach(([k, v]) => root.style.setProperty(`--color-${k}`, v as string));
    root.style.setProperty('--font-sans', fonts.sans);
  }, []);

  return (
    <ThemeContext.Provider value={theme}>
      <div className="bg-background font-sans text-text min-h-screen" style={{ fontFamily: 'var(--font-sans)' }}>
        {children}
      </div>
    </ThemeContext.Provider>
  );
};




