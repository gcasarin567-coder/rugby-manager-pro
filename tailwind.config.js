/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Brand rugby
        verde: {
          DEFAULT: '#0A3D2E',
          50:  '#E8F5F0',
          100: '#C3E5D7',
          200: '#9DD4BE',
          300: '#77C4A5',
          400: '#51B38C',
          500: '#2B9B6A', // variante chiara
          600: '#0A3D2E', // principale
          700: '#083328',
          800: '#062820',
          900: '#041E18',
        },
        oro: {
          DEFAULT: '#D4AF37',
          50:  '#FBF6E3',
          100: '#F5E9B9',
          200: '#EEDC8E',
          300: '#E7CF64',
          400: '#E0C23A',
          500: '#D4AF37', // principale
          600: '#B8962E',
          700: '#9C7E26',
          800: '#80651E',
          900: '#644D16',
        },
        // Semantic
        background: '#F5F2EB', // pergamena
        surface:    '#FFFFFF',
        muted:      '#8A8880',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        body:    ['"Source Sans 3"', 'sans-serif'],
        mono:    ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        card:  '0 2px 12px rgba(10, 61, 46, 0.10)',
        'card-hover': '0 6px 24px rgba(10, 61, 46, 0.18)',
        button: '0 4px 14px rgba(10, 61, 46, 0.25)',
      },
      borderRadius: {
        xl2: '1rem',
        xl3: '1.5rem',
      },
      minHeight: {
        touch: '44px', // min touch target iOS/Android
      },
    },
  },
  plugins: [],
}
