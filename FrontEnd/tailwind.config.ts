import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      colors: {
        primary: {
          50: '#fefce8',
          100: '#fdf9c4',
          200: '#fbf28c',
          300: '#f8e94a',
          400: '#f4dd1a',
          500: '#ebf19c',
          600: '#d4d85a',
          700: '#a39f1e',
          800: '#7a7514',
          900: '#555110',
        },
        accent: {
          50: '#fefce8',
          100: '#fdf9c4',
          200: '#fbf28c',
          300: '#f8e94a',
          400: '#f4dd1a',
          500: '#ebf19c',
          600: '#d4d85a',
          700: '#a39f1e',
          800: '#7a7514',
          900: '#555110',
        },
        neutral: {
          50: '#fafafa',
          100: '#f4f4f5',
          200: '#e4e4e7',
          300: '#d4d4d8',
          400: '#a1a1aa',
          500: '#71717a',
          600: '#52525b',
          700: '#3f3f46',
          800: '#18181b',
          900: '#111113',
          950: '#09090b',
        },
      },
    },
  },
  plugins: [],
};

export default config;
