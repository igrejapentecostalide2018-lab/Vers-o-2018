/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brasil: {
          verde: "#009c37",
          amarelo: "#ffdf00",
          azul: "#002776",
          branco: "#ffffff",
          fundo: "#f4f4f5",
        }
      }
    },
  },
  plugins: [],
}