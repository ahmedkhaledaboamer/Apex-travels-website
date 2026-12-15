/**
 * Apex Aora Travels palette — taken from the logo:
 * violet → electric blue infinity, silver lettering, midnight backdrop.
 * `primary` = brand violet, `gold` = accent electric blue (token name kept so every component picks it up).
 */
export default {
  content: [
  './index.html',
  './src/**/*.{js,ts,jsx,tsx}'
],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#7B2FF2', dark: '#5B1FC4', deep: '#140C3A', light: '#F1EAFF' },
        gold: { DEFAULT: '#2D8CFF', light: '#8CC8FF', dark: '#1660D4' },
        silver: { DEFAULT: '#C9CED8', light: '#EEF0F5', dark: '#8A90A0' },
        dome: '#1F7A4D',
        navy: '#1E2A78',
        ink: '#151130',
        cloud: '#F7F6FC',
      },
      backgroundImage: {
        brand: 'linear-gradient(100deg, #A43BF5 0%, #6A4BFF 48%, #2D8CFF 100%)',
      },
      fontFamily: {
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(21,17,48,0.04), 0 10px 30px -12px rgba(21,17,48,0.14)',
        lift: '0 2px 6px rgba(21,17,48,0.06), 0 28px 56px -20px rgba(91,31,196,0.35)',
        glass: '0 8px 32px -8px rgba(20,12,58,0.3), inset 0 1px 0 rgba(255,255,255,0.4)',
        gold: '0 10px 28px -10px rgba(106,75,255,0.75)',
      },
      borderRadius: { '4xl': '2rem' },
      transitionTimingFunction: { brand: 'cubic-bezier(0.23, 1, 0.32, 1)' },
    },
  },
  plugins: [],
};
