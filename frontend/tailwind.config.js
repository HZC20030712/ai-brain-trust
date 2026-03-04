/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Light mode colors
        'nexus': {
          'glass-bg': 'rgba(255, 255, 255, 0.15)',
          'glass-border': 'rgba(255, 255, 255, 0.25)',
          'text-main': '#2c3e50',
          'text-secondary': '#607d8b',
          'accent-primary': '#69b3a2',
          'accent-secondary': '#FDB813',
        },
      },
      fontFamily: {
        'sans': ['Inter', 'system-ui', 'sans-serif'],
        'serif-display': ['Playfair Display', 'Georgia', 'serif'],
      },
      animation: {
        'gradient-breath': 'gradient-breath 38s ease infinite',
        'spin-slow': 'taichi-spin 20s linear infinite',
        'float': 'float 6s ease-in-out infinite',
      },
      keyframes: {
        'gradient-breath': {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        'taichi-spin': {
          from: { transform: 'translate(-50%, -50%) rotate(0deg)' },
          to: { transform: 'translate(-50%, -50%) rotate(360deg)' },
        },
        'float': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-5px)' },
        },
      },
      backdropBlur: {
        'glass': '12px',
      },
    },
  },
  plugins: [],
}
