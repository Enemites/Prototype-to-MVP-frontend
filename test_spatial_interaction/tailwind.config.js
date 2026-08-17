/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cyber: {
          dark: '#0b0f19',
          panel: '#10172a',
          cyan: '#00f0ff',
          pink: '#ff0055',
          green: '#39ff14',
          amber: '#ffe600',
          blue: '#0a2540',
          border: 'rgba(0, 240, 255, 0.25)',
          muted: '#4b5563',
        }
      },
      fontFamily: {
        mono: ['Consolas', 'Monaco', 'Courier New', 'monospace'],
        display: ['Orbitron', 'Consolas', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'glow-cyan': '0 0 15px rgba(0, 240, 255, 0.4)',
        'glow-cyan-lg': '0 0 25px rgba(0, 240, 255, 0.6)',
        'glow-pink': '0 0 15px rgba(255, 0, 85, 0.4)',
        'glow-green': '0 0 15px rgba(57, 255, 20, 0.4)',
        'glow-amber': '0 0 15px rgba(255, 230, 0, 0.4)',
      },
      animation: {
        'pulse-fast': 'pulse 1s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'scanline': 'scanline 8s linear infinite',
      },
      keyframes: {
        scanline: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' },
        }
      }
    },
  },
  plugins: [],
}
