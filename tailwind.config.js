/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,js,ts}'],
  theme: {
    extend: {
      colors: {
        primary: '#5c6ac4',
        secondary: '#ecc94b',
        background: {
          light: '#f4f5f9',
          dark: '#18181b',
          DEFAULT: '#fff'
        }
      }
    }
  },
  darkMode: 'class',
  plugins: []
}
