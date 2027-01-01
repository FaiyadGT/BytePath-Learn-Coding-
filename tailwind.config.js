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
        'grow-up': { from: { transform: 'scaleY(0)' }, to: { transform: 'none' } },
        'grow-across': { from: { transform: 'scaleX(0)' }, to: { transform: 'none' } },
        pop: { '0%': { transform: 'scale(0.6)', opacity: '0' }, '70%': { transform: 'scale(1.12)' }, '100%': { transform: 'none', opacity: '1' } },
      },
      animation: {
        rise: 'rise 160ms ease-out',
        // `both` keeps the starting state during a staggered delay.
        'grow-up': 'grow-up 600ms cubic-bezier(0.2, 0.8, 0.2, 1) both',
        'grow-across': 'grow-across 400ms ease-out both',
        pop: 'pop 260ms ease-out',
      },
    },
  },
  plugins: [],
}
