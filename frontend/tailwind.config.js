/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        neutral: {
          0: '#FFFFFF',
          50: '#F8FAFC',
          100: '#F1F5F9',
          200: '#E2E8F0',
          300: '#CBD5E1',
          400: '#94A3B8',
          500: '#64748B',
          600: '#475569',
          700: '#334155',
          800: '#1E293B',
          900: '#0F172A',
        },
        bg: '#F8FAFC',
        surface: '#FFFFFF',
        'surface-alt': '#F1F5F9',
        border: '#E2E8F0',
        'border-strong': '#CBD5E1',
        text: '#1E293B',
        'text-muted': '#64748B',
        'text-subtle': '#94A3B8',
        // Set as CSS variables so a merchant's own colour can replace them on the kiosk (lib/brand.ts).
        primary: 'rgb(var(--c-primary) / <alpha-value>)',
        'primary-hover': 'rgb(var(--c-primary-hover) / <alpha-value>)',
        'primary-active': 'rgb(var(--c-primary-active) / <alpha-value>)',
        'primary-subtle': 'rgb(var(--c-primary-subtle) / <alpha-value>)',
        'primary-ink': 'rgb(var(--c-primary-ink) / <alpha-value>)',
        'on-primary': 'rgb(var(--c-on-primary) / <alpha-value>)',
        success: '#22C55E',
        'success-strong': '#15803D',
        'success-subtle': '#F0FDF4',
        warning: '#F59E0B',
        'warning-strong': '#B45309',
        'warning-subtle': '#FFFBEB',
        danger: '#EF4444',
        'danger-strong': '#B91C1C',
        'danger-subtle': '#FEF2F2',
        info: '#3B82F6',
        'info-subtle': '#EFF6FF',
      },
      fontFamily: {
        display: ['var(--font-display)', 'sans-serif'],
        body: ['var(--font-body)', 'sans-serif'],
        sans: ['Inter Variable', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        sm: '0.375rem',
        md: '0.5rem',
        lg: '0.75rem',
        xl: '1rem',
        full: '9999px',
      },
      boxShadow: {
        sm: '0 1px 2px rgba(15, 23, 42, 0.06)',
        md: '0 2px 8px rgba(15, 23, 42, 0.08), 0 1px 2px rgba(15, 23, 42, 0.04)',
        lg: '0 8px 24px rgba(15, 23, 42, 0.12), 0 2px 6px rgba(15, 23, 42, 0.06)',
      },
      transitionDuration: {
        fast: '120ms',
        base: '200ms',
        slow: '320ms',
        enter: '480ms',
      },
      transitionTimingFunction: {
        DEFAULT: 'ease-out',
      },
      aspectRatio: {
        frame: '4 / 3',
      },
      fontSize: {
        kiosk: ['3rem', { lineHeight: '3.25rem' }],
        count: ['8rem', { lineHeight: '8rem' }],
      },
      animation: {
        enter: 'enter 480ms ease-out',
      },
      keyframes: {
        enter: { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'none' } },
      },
    },
  },
  plugins: [require('@tailwindcss/forms')],
}
