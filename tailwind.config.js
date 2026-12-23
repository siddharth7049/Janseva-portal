/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        obsidian: '#0D0E10',
        'bg-card': '#161A1F',
        silver: '#8E9196',
        'silver-dim': '#5A5D63',
      },
    },
  },
  plugins: [],
};
