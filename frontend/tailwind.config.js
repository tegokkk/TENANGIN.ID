/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#f4f8f2',
          100: '#e5efe0',
          200: '#d8e5c8',
          300: '#b5d1a5',
          400: '#8ab86e',
          500: '#5e9a69',
          600: '#44825d',
          700: '#2c6b53',
          800: '#144a47',
          900: '#0e3533',
        },
        mint: {
          50: '#f3f8f6',
          100: '#e1efe9',
          200: '#c2dfd4',
          500: '#82b29a',
          600: '#44825d',
          700: '#144a47',
        },
        cream: {
          50: '#fdfcf9',
          100: '#faf9f5',
          200: '#f2efe6',
        },
      },
      boxShadow: {
        soft: '0 8px 30px rgba(20, 74, 71, 0.07)',
      },
    },
  },
  plugins: [],
};
