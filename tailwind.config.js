/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        cream: '#FDFCF8',
        sand: '#F3F0E6',
        sage: '#84A98C',
        coral: '#E29578',
        slate: '#6D6875',
        charcoal: '#2F3E46',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 20px 60px var(--shadow-color, rgba(47,62,70,0.12))',
      },
      borderRadius: {
        '3xl': '1.75rem',
      },
    },
  },
  plugins: [],
};

