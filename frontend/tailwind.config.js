/** @type {import('tailwindcss').Config} */

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

// The dashboard's accent ("cyan") reads CSS variables, so it switches with the site's red-team mode.
const accent = Object.fromEntries(SHADES.map((shade) => [shade, `rgb(var(--accent-${shade}) / <alpha-value>)`]));

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    // Square edges everywhere, like the rest of the site.
    borderRadius: {
      none: '0',
      sm: '0',
      DEFAULT: '0',
      md: '0',
      lg: '0',
      xl: '0',
      '2xl': '0',
      '3xl': '0',
      full: '0',
    },
    extend: {
      colors: {
        white: '#f2f2ee',
        black: '#050505',
        // Neutrals: ink to paper.
        slate: {
          50: '#f7f7f4',
          100: '#f2f2ee',
          200: '#e0e0dc',
          300: '#c3c3bf',
          400: '#939391',
          500: '#7b7b77',
          600: '#5c5c59',
          700: '#474745',
          800: '#21211f',
          900: '#111111',
          950: '#0b0b0b',
        },
        cyan: accent,
        // Success stays green, even in red-team mode.
        emerald: {
          50: '#effff5',
          100: '#d8ffe8',
          200: '#b2ffd2',
          300: '#7dffb4',
          400: '#3dff8f',
          500: '#2ae67a',
          600: '#1fb962',
          700: '#198f4d',
          800: '#146b3a',
          900: '#0f4f2b',
          950: '#072a17',
        },
        rose: {
          50: '#fff1f1',
          100: '#ffe0e0',
          200: '#ffc5c5',
          300: '#ff9d9d',
          400: '#ff6b6b',
          500: '#ff3b4a',
          600: '#e0243a',
          700: '#b81a2e',
          800: '#8f1626',
          900: '#6e1420',
          950: '#3d070d',
        },
        // Secondary highlights (critique, rules) in paper tones instead of a second hue.
        purple: {
          50: '#f7f7f4',
          100: '#f2f2ee',
          200: '#e4e4e0',
          300: '#d4d4d0',
          400: '#c3c3bf',
          500: '#6f6f6b',
          600: '#3d3d3b',
          700: '#2f2f2d',
          800: '#232321',
          900: '#191918',
          950: '#111110',
        },
      },
      fontFamily: {
        sans: ['"Geist Variable"', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
        mono: ['"Geist Mono Variable"', 'ui-monospace', 'SFMono-Regular', 'Consolas', 'monospace'],
        display: ['"Big Shoulders Display Variable"', '"Arial Narrow"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
