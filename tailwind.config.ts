import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        gold: {
          DEFAULT: 'rgb(var(--color-gold-rgb, 212 175 55) / <alpha-value>)',
          light: 'rgb(var(--color-gold-light-rgb, 232 199 102) / <alpha-value>)',
          dark: 'rgb(var(--color-gold-dark-rgb, 166 134 42) / <alpha-value>)'
        },
        background: 'rgb(var(--color-background-rgb, 5 5 5) / <alpha-value>)',
        surface: 'rgb(var(--color-surface-rgb, 13 13 13) / <alpha-value>)',
        border: '#1F1F1F'
      },
      fontFamily: {
        sans: ['var(--font-ibm-plex-arabic)', 'sans-serif']
      },
      boxShadow: {
        gold: '0 0 40px -10px rgb(var(--color-gold-rgb, 212 175 55) / 0.35)',
        'gold-sm': '0 0 20px -8px rgb(var(--color-gold-rgb, 212 175 55) / 0.4)'
      },
      backgroundImage: {
        'gold-gradient': 'linear-gradient(135deg, rgb(var(--color-gold-rgb, 212 175 55)) 0%, rgb(var(--color-gold-gradient-mid-rgb, 244 229 161)) 50%, rgb(var(--color-gold-dark-rgb, 166 134 42)) 100%)'
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        },
        glow: {
          '0%,100%': { opacity: '0.5' },
          '50%': { opacity: '1' }
        }
      },
      animation: {
        'fade-up': 'fade-up 0.5s ease-out both',
        glow: 'glow 3s ease-in-out infinite'
      }
    }
  },
  plugins: []
};

export default config;
