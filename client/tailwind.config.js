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
        swar: {
          bg: 'var(--swar-bg)',
          'bg-2': 'var(--swar-bg-2)',
          card: 'var(--swar-surface)',
          surface: 'var(--swar-surface)',
          'surface-2': 'var(--swar-surface-2)',
          'surface-3': 'var(--swar-surface-3)',
          text: 'var(--swar-text)',
          muted: 'var(--swar-muted)',
          border: 'var(--swar-border)',
          accent: 'var(--swar-accent)',
          'accent-hover': 'var(--swar-accent-hover)',
          brass: 'var(--swar-brass)',
          'brass-hover': 'var(--swar-brass-hover)',
          burgundy: 'var(--swar-burgundy)',
          'burgundy-hover': 'var(--swar-burgundy-hover)',
          ivory: 'var(--swar-ivory)',
          charcoal: 'var(--swar-charcoal)',
          'studio-black': '#171614',
          // Semantic & backward-compatible aliases mapped strictly to the studio palette
          marigold: 'var(--swar-brass)',
          'marigold-hover': 'var(--swar-brass-hover)',
          orange: 'var(--swar-brass)',
          blue: 'var(--swar-brass)',
          violet: 'var(--swar-burgundy)',
          purple: 'var(--swar-burgundy)',
          ice: 'var(--swar-ivory)',
          gold: 'var(--swar-brass)',
          success: 'var(--swar-success)',
          danger: 'var(--swar-danger)',
          forest: 'var(--swar-surface-2)',
          'forest-light': 'var(--swar-burgundy)',
          'forest-dark': 'var(--swar-bg-2)',
          'ivory-dark': 'var(--swar-muted)',
          'ivory-border': 'var(--swar-border)',
          'charcoal-light': 'var(--swar-muted)'
        }
      },
      fontFamily: {
        serif: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Instrument Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        devanagari: ['"Tiro Devanagari Hindi"', 'Georgia', 'serif'],
        mono: ['"Space Mono"', 'monospace']
      },
      boxShadow: {
        'studio-sm': '0 2px 8px -2px rgba(0, 0, 0, 0.35)',
        'studio-md': '0 10px 28px -8px rgba(0, 0, 0, 0.45)',
        'studio-lg': '0 18px 44px -12px rgba(0, 0, 0, 0.55)',
        'brass-ring': '0 0 0 1px rgba(177, 138, 80, 0.35)'
      },
      animation: {
        'waveform': 'waveform 1.2s ease-in-out infinite alternate',
        'fade-in': 'fadeIn 0.3s ease-out forwards',
        'pulse-subtle': 'pulseSubtle 2.4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 24s linear infinite'
      },
      keyframes: {
        waveform: {
          '0%': { height: '15%' },
          '100%': { height: '95%' }
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        },
        pulseSubtle: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.65' }
        }
      }
    },
  },
  plugins: [],
}
