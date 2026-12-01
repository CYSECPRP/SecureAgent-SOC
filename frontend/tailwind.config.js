/** @type {import('tailwindcss').Config} */

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

// The dashboard's highlight ("cyan") reads CSS variables from index.css: bright greys up to white.
const accent = Object.fromEntries(SHADES.map((shade) => [shade, `rgb(var(--accent-${shade}) / <alpha-value>)`]));

// Black-to-white neutrals for surfaces, borders and text.
const neutral = {
  50: '#fafafa',
  100: '#f5f5f5',
  200: '#e5e5e5',
  300: '#d4d4d4',
  400: '#a3a3a3',
  500: '#7c7c7c',
  600: '#525252',
  700: '#404040',
  800: '#262626',
  900: '#171717',
  950: '#0a0a0a',
};

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        white: '#fafafa',
        black: '#000000',
        slate: neutral,
        cyan: accent,
        // Success reads as the bright highlight: only severity keeps a hue.
        emerald: accent,
        purple: neutral,
        // Muted severity colors: critical and high.
        rose: {
          50: '#fdf2f3',
          100: '#fbe4e6',
          200: '#f5c2c6',
          300: '#ec9aa0',
          400: '#e5636a',
          500: '#d64f57',
          600: '#b93b43',
          700: '#96303a',
          800: '#6f252c',
          900: '#4f1c21',
          950: '#2b0e11',
        },
        amber: {
          50: '#fbf6ec',
          100: '#f6ebd2',
          200: '#ecd6a5',
          300: '#e2bf76',
          400: '#d6a24a',
          500: '#c08a33',
          600: '#9f7029',
          700: '#7d5822',
          800: '#5b411b',
          900: '#3f2e14',
          950: '#22190b',
        },
      },
      fontFamily: {
        sans: ['"Geist Variable"', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
        mono: ['"Geist Mono Variable"', 'ui-monospace', 'SFMono-Regular', 'Consolas', 'monospace'],
        display: ['"Geist Variable"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
