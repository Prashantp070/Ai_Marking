module.exports = {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#060606',
        card: '#101010',
        accentBlue: '#00f0ff',
        accentPurple: '#8a2be2',
        accentCyan: '#00ffff',
        gray: '#8c8c8c',
      },
      backdropBlur: {
        xs: '2px',
        sm: '4px',
        md: '8px',
        lg: '12px',
        xl: '16px',
      },
      boxShadow: {
        glass: '0 4px 30px rgba(0,0,0,0.5)',
        glow: '0 0 10px var(--tw-gradient-from)',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic': 'conic-gradient(var(--tw-gradient-stops))',
      },
      animation: {
        'glow': 'glow 2s infinite ease-in-out',
        'float': 'float 6s ease-in-out infinite',
        'cursor-pulse': 'cursor-pulse 1.5s ease-in-out infinite',
      },
      keyframes: {
        glow: {
          '0%, 100%': { boxShadow: '0 0 10px var(--tw-gradient-from)' },
          '50%': { boxShadow: '0 0 20px var(--tw-gradient-to)' },
        },
        float: {
          '0%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-20px)' },
          '100%': { transform: 'translateY(0px)' },
        },
        'cursor-pulse': {
          '0%': { transform: 'scale(1)', opacity: '0.8' },
          '50%': { transform: 'scale(1.2)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '0.8' },
        },
      },
    },
  },
  plugins: [],
};
