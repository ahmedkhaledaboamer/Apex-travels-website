/**
 * Apex Aora palette. Neutral surfaces are CSS variables (see index.css) so the whole UI
 * switches to dark mode by toggling the `dark` class on <html>, with no `dark:` variants needed.
 */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#7B2FF2', dark: v('primary-dark'), deep: '#140C3A', soft: v('primary-soft') },
        accent: { DEFAULT: '#2D8CFF', light: '#8CC8FF', dark: '#1660D4' },
        ink: v('ink'),
        canvas: v('canvas'),
        surface: v('surface'),
        muted: v('muted'),
        line: v('line')
      },
      backgroundImage: { brand: 'linear-gradient(100deg, #A43BF5 0%, #6A4BFF 48%, #2D8CFF 100%)' },
      fontFamily: {
        sans: ['Inter', 'Cairo', 'system-ui', 'sans-serif'],
        arabic: ['Cairo', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        soft: '0 1px 2px rgb(0 0 0 / 0.04), 0 8px 24px -12px rgb(21 17 48 / 0.14)',
        pop: '0 24px 64px -16px rgb(21 17 48 / 0.35)',
        brand: '0 10px 28px -10px rgba(106,75,255,0.6)'
      },
      keyframes: {
        'slide-in': { from: { opacity: '0', transform: 'translateX(24px)' }, to: { opacity: '1', transform: 'none' } },
        'pop-in': { from: { opacity: '0', transform: 'translateY(-8px) scale(.98)' }, to: { opacity: '1', transform: 'none' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } }
      },
      animation: {
        'slide-in': 'slide-in .22s cubic-bezier(.23,1,.32,1)',
        'pop-in': 'pop-in .18s cubic-bezier(.23,1,.32,1)',
        'fade-in': 'fade-in .15s ease-out'
      }
    }
  },
  plugins: []
};
