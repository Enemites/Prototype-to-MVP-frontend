/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
        "./Layout.jsx",
        "./Pages/**/*.{js,jsx}",
        "./Components/**/*.{js,jsx}"
    ],
    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', 'IBM Plex Sans', 'system-ui', '-apple-system', 'sans-serif'],
                mono: ['IBM Plex Mono', 'ui-monospace', 'monospace'],
            },
            colors: {
                canvas: '#07080B',
                surface: {
                    1: '#0E1118',
                    2: '#151A24',
                },
                ink: {
                    1: '#EAF0FF',
                    2: 'rgba(234,240,255,0.72)',
                    3: 'rgba(234,240,255,0.52)',
                },
                accent: {
                    primary: '#62FFB6',
                    secondary: '#7AA7FF',
                    danger: '#FF5A6A',
                },
                zinc: {
                    950: '#09090b',
                }
            },
            boxShadow: {
                panel: '0 0 0 1px rgba(255,255,255,0.06), 0 18px 50px rgba(0,0,0,0.55)',
                modal: '0 0 0 1px rgba(255,255,255,0.10), 0 30px 90px rgba(0,0,0,0.70)',
                glowPrimary: '0 0 0 1px rgba(98,255,182,0.35), 0 0 24px rgba(98,255,182,0.18)',
                glowSecondary: '0 0 0 1px rgba(122,167,255,0.35), 0 0 24px rgba(122,167,255,0.16)',
            },
            animation: {
                'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
                'float': 'float 4s ease-in-out infinite',
                'shimmer': 'shimmer 2s infinite',
                'glow-pulse': 'glow-pulse 2s ease-in-out infinite',
            },
            keyframes: {
                'pulse-glow': {
                    '0%, 100%': { opacity: '1' },
                    '50%': { opacity: '0.6' },
                },
                'float': {
                    '0%, 100%': { transform: 'translateY(0)' },
                    '50%': { transform: 'translateY(-12px)' },
                },
                'shimmer': {
                    '0%': { backgroundPosition: '-200% 0' },
                    '100%': { backgroundPosition: '200% 0' },
                },
                'glow-pulse': {
                    '0%, 100%': { boxShadow: '0 0 18px rgba(98, 255, 182, 0.22)' },
                    '50%': { boxShadow: '0 0 34px rgba(98, 255, 182, 0.34)' },
                },
            },
        },
    },
    plugins: [],
}
