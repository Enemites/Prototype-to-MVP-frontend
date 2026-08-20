/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
        "./Layout.jsx",
        "./Components/**/*.{js,jsx}"
    ],
    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
                display: ['Space Grotesk', 'system-ui', 'sans-serif'],
                mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
            },
            colors: {
                nova: {
                    void: '#0F1117',
                    surface: '#1C2030',
                    hover: '#252A3A',
                    divider: '#333849',
                    bone: '#E8E4D9',
                    muted: '#9DA3B4',
                    brand: '#D97757',
                    red: '#D4453A',
                    amber: '#F2A93B',
                    green: '#3DDC84',
                },
            },
            boxShadow: {
                panel: 'none',
            },
            animation: {
                'screen-in': 'screen-in 200ms ease both',
            },
            keyframes: {
                'screen-in': {
                    from: { opacity: '0', transform: 'translateY(6px)' },
                    to: { opacity: '1', transform: 'translateY(0)' },
                },
            },
        },
    },
    plugins: [],
}
