/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Montserrat', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        sidebar: {
          DEFAULT: '#204798',
          hover: '#1a3c82',
          active: '#F5333F',
        },
        brand: {
          red: '#F5333F',
          'red-dark': '#d62b36',
          blue: '#204798',
          'blue-dark': '#1a3c82',
        },
      },
    },
  },
  plugins: [],
}
