/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        'grid-cyan': '#00D4FF',
        'grid-green': '#00FF88',
        'grid-amber': '#FFB800',
        'grid-red': '#FF4444',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow-pulse': 'glowPulse 3s ease-in-out infinite',
        'float': 'floatY 7s ease-in-out infinite',
        'shimmer': 'shimmer 1.4s linear infinite',
        'gradient-shift': 'gradientShift 6s ease infinite',
        'spin-slow': 'spinSlow 14s linear infinite',
      }
    },
  },
  plugins: [],
}
