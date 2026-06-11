/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class', // <--- Add this single line
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [], // <--- Remove the custom plugin
}