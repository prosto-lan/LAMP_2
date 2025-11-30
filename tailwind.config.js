/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}", // <--- ЭТА СТРОКА САМАЯ ВАЖНАЯ
  ],
  theme: {
    extend: {
      colors: {
        cyber: {
          background: '#021214',
          surface: '#052e2b',
          primary: '#2dd4bf',
          secondary: '#115e59',
          dim: '#99f6e4',
        }
      },
      fontFamily: {
        sans: ['Segoe UI', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}