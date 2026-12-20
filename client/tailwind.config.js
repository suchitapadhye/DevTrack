/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: { fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui'] }, colors: { ink: '#192522', forest: '#1b5948', mint: '#e7f2ed', paper: '#f6f7f4' }, boxShadow: { soft: '0 18px 50px rgba(24, 44, 36, .07)' } } },
  plugins: []
};
