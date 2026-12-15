/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#111827',
        surface: '#FFFFFF',
        canvas: '#F8F7F4',
        line: '#E7E5E0',
        muted: '#6B7280',
        sage: '#8A9A83',
      },
    },
  },
  plugins: [],
};
