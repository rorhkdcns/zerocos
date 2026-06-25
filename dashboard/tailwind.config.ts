import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        primary: '#e94560',
        dark: '#1a1a2e',
      },
    },
  },
  plugins: [],
};

export default config;
