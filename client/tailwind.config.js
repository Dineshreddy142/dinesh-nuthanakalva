/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      colors: {
        cosmic: {
          950: "#070612",
          900: "#0d0b21",
          800: "#141132",
        },
      },
    },
  },
  plugins: [],
};
