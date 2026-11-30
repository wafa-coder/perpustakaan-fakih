/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        rak: '#e8ebe3',
        kartu: '#fcfbf4',
        ink: '#1c2622',
        hijau: { DEFAULT: '#14342b', dark: '#0d2620', light: '#dfe8e2' },
        kuningan: '#a8791f',
        anggur: '#6b1f2a',
      },
      fontFamily: {
        serif: ['"Source Serif 4"', 'Georgia', 'serif'],
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
