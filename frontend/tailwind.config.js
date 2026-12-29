/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Taken from the Figma screens in /screens
        page: '#161b2b',
        surface: '#1f2638',
        raised: '#262e44',
        selected: '#2e2a50',
        line: '#36405c',
        track: '#323b55',
        control: '#7a88ab',
        content: '#f8f8f2',
        muted: '#a9b3cc',
        accent: { DEFAULT: '#66d9ef', soft: '#1d3a4d' },
        warning: { DEFAULT: '#fd971f', soft: '#46331f' },
        danger: { DEFAULT: '#ff5c93', soft: '#4a2238' },
        // One colour for each SQL clause
        clause: {
          from: '#a6e22e',
          where: '#fd971f',
          group: '#ae81ff',
          having: '#fd971f',
          select: '#66d9ef',
          order: '#f8f8f2',
        },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        xl: '12px',
        '2xl': '16px',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
