/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        accent: '#7c3aed',
        mint: '#34d399',
        ember: '#fb923c',
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(255,255,255,0.08), 0 20px 70px rgba(8,15,40,0.45)',
      },
    },
  },
  plugins: [],
};
