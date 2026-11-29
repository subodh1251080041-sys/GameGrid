/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#080a0f',
        charcoal: '#0f131b',
        slatecard: '#151a24',
        slateelevated: '#1c2331',
        limeaccent: '#b4f82b',
        limehover: '#c7ff52',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 28px -6px rgba(180, 248, 43, 0.25)',
        card: '0 12px 32px -12px rgba(0, 0, 0, 0.65)',
      },
    },
  },
  plugins: [],
};

