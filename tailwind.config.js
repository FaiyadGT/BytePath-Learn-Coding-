/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#0b0c0e',
        panel: '#111214',
        raised: '#18191c',
        hover: '#1e2023',
        line: { DEFAULT: '#232528', strong: '#34373c' },
        ink: { DEFAULT: '#f1f1f2', 2: '#b0b2b9', 3: '#83868f' },
        accent: { DEFAULT: '#c6f36a', hover: '#d3f98a', ink: '#12160a' },
        // Text shades; the `mark` shades are validated for charts on the panel colour.
        easy: { DEFAULT: '#4fc3ab', mark: '#2fa38c' },
        medium: { DEFAULT: '#d9a93a', mark: '#b98a00' },
        hard: { DEFAULT: '#ee7596', mark: '#d9507a' },
        pass: '#4fc3ab',
        fail: '#ee7596',
        chart: '#86ad35',
      },
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', '"DM Sans"', 'sans-serif'],
        mono: ['"DM Mono"', 'ui-monospace', 'Consolas', 'monospace'],
      },
      fontSize: {
        xs: ['12px', '16px'],
        sm: ['13px', '20px'],
        base: ['14px', '22px'],
        lg: ['16px', '24px'],
      },
      keyframes: {
        rise: { from: { opacity: '0', transform: 'translateY(4px)' }, to: { opacity: '1', transform: 'none' } },
      },
      animation: { rise: 'rise 160ms ease-out' },
    },
  },
  plugins: [],
}
