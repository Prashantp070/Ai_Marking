/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        background: '#0A0A0C',
        foreground: '#f3f4f6',
        'foreground-light': '#e5e7eb',
        'foreground-lighter': '#f3f4f6',
        'foreground-muted': '#9ca3af',
        'foreground-dim': '#6b7280',
        'foreground-darker': '#4b5563',
        card: '#101010',
        'primary-dark': '#c2542e',
        accentBlue: '#00f0ff',
        accentPurple: '#8a2be2',
        accentCyan: '#00ffff',
        primary: {
          DEFAULT: '#d4633a',
          50: '#fdf6f4',
          100: '#fbece7',
          200: '#f7d6cd',
          300: '#f1b4a3',
          400: '#e7886f',
          500: '#d4633a',
          600: '#c2542e',
          700: '#a24223',
          800: '#863820',
          900: '#70321e',
        },
        brand: {
          bg: '#0A0A0C',
          surface: '#111115',
          card: '#16161c',
          border: 'rgba(255,255,255,0.06)',
          purple: '#8B5CF6',
          blue: '#3B82F6',
          emerald: '#22C55E',
          amber: '#F59E0B',
          red: '#EF4444',
        },
        sage: {
          400: '#22c55e',
          500: '#10b981',
          600: '#059669',
        },
        sand: {
          100: '#f9fafb',
          200: '#f3f4f6',
          300: '#e5e7eb',
          400: '#9ca3af',
          500: '#6b7280',
        },
        warm: {
          850: '#111827',
          900: '#0f172a',
          950: '#0B0F17',
        },
        honey: {
          400: '#fbbf24',
          500: '#f59e0b',
        },
        rose: {
          400: '#f87171',
          500: '#ef4444',
        },
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'float-delayed': 'float 8s ease-in-out 2s infinite',
        'pulse-soft': 'pulseSoft 3s ease-in-out infinite',
        'shimmer': 'shimmer 2s linear infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
        'scan': 'scan 2.5s ease-in-out infinite',
        'flip': 'flip 3s ease-in-out infinite',
        'pulse-border': 'pulseBorder 2s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px) translateX(0px)' },
          '50%': { transform: 'translateY(-12px) translateX(6px)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '0.3', transform: 'scale(1)' },
          '50%': { opacity: '0.6', transform: 'scale(1.03)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        glow: {
          '0%': { boxShadow: '0 0 15px rgba(212, 99, 58, 0.15)' },
          '100%': { boxShadow: '0 0 30px rgba(212, 99, 58, 0.35)' },
        },
        scan: {
          '0%, 100%': { top: '0%', opacity: '0' },
          '10%': { opacity: '1' },
          '90%': { opacity: '1' },
          '100%': { top: '100%', opacity: '0' },
        },
        flip: {
          '0%, 100%': { transform: 'rotateY(0deg)' },
          '50%': { transform: 'rotateY(10deg)' },
        },
        pulseBorder: {
          '0%, 100%': { borderColor: 'rgba(212, 99, 58, 0.2)' },
          '50%': { borderColor: 'rgba(212, 99, 58, 0.6)' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
}
