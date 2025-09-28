import type { Config } from 'tailwindcss'

const config: Config = {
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
          700: '#b8bc3a',
          800: '#969a2f',
          900: '#7c7f29',
        },
        accent: {
          50: '#fefce8',
          100: '#fdf9c4',
          200: '#fbf28c',
          300: '#f8e94a',
          400: '#f4dd1a',
          500: '#ebf19c',
          600: '#d4d85a',
          700: '#b8bc3a',
          800: '#969a2f',
          900: '#7c7f29',
        },
        neutral: {
          50: '#fafafa',
          100: '#f5f5f5',
          200: '#e5e5e5',
          300: '#d4d4d4',
          400: '#a3a3a3',
          500: '#737373',
          600: '#525252',
          700: '#404040',
          800: '#262626',
          900: '#171717',
        }
      },
    },
  },
  plugins: [],
}
export default config
