/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
        display: ['"Fredoka"', '"Be Vietnam Pro"', 'sans-serif']
      },
      colors: {
        scratch: {
          motion: '#4C97FF',
          looks: '#9966FF',
          sound: '#CF63CF',
          events: '#FFBF00',
          control: '#FFAB19',
          sensing: '#5CB1D6',
          operators: '#59C059',
          variables: '#FF8C1A',
          myblocks: '#FF6680',
          pen: '#0FBD8C'
        }
      }
    }
  },
  plugins: []
};
