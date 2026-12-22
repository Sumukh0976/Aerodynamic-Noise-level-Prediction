/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        navy: "#07111f",
        cyan: "#6ee7f9",
        electric: "#6096ff",
      },
    },
  },
  plugins: [],
};
