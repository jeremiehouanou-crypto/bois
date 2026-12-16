/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#F0F5F1',
          100: '#DCE8DE',
          200: '#B9D1BF',
          300: '#8DB59A',
          400: '#5C8E6E',
          500: '#3D6B4F',
          600: '#2E5540',
          700: '#1F3D2B',
          800: '#162C1F',
          900: '#0F1F16',
        },
        beige: {
          50: '#FFFFFF',
          100: '#F5FAF6',
          200: '#E5EFE7',
          300: '#D0E0D4',
          400: '#B8CFBE',
        },
        cream: '#FFFFFF',
        ink: '#162C1F',
        inkSoft: '#355A40',
        success: '#2E7D46',
        warning: '#3D6B4F',
        error: '#1F3D2B',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out both',
        'fade-up': 'fadeUp 0.6s ease-out both',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
