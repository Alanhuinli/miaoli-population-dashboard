/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Noto Sans TC"', '"Microsoft JhengHei"', '"Segoe UI"', 'sans-serif'],
      },
      colors: {
        pbi: {
          bg: '#F3F2F1',
          panel: '#FFFFFF',
          border: '#E1DFDD',
          dark: '#252423',
          muted: '#605E5C',
          yellow: '#F2C811',
          teal: '#118DFF',
          navy: '#12239E',
          coral: '#E66C37',
          purple: '#6B007B',
          green: '#107C10',
          red: '#D13438',
        }
      }
    },
  },
  plugins: [],
}
