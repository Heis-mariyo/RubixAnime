import type { Config } from 'tailwindcss';

export default {
  content: [
    "./src/**/*.{html,ts}",
    "./src/app/**/*.{html,ts}",
    "./src/index.html"
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Noto Sans"', '"Noto Sans JP"', 'sans-serif'],
        jp: ['"Noto Sans JP"', '"Noto Sans"', 'sans-serif'],
      },
      colors: {
        'deep-teal': '#1F3A3D',
        'soft-teal': '#2C4F52',
        'muted-teal': '#355E62',
        'night-teal': '#172C2E',
        'cream': '#F3E9D2',
        'sunset-coral': '#F28C6F',
        'sage': '#A9C8B0',
      },
      animation: {
        'fade-in-up': 'fadeInUp 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards',
      },
      keyframes: {
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        }
      }
    },
  },
  plugins: [],
} satisfies Config;
