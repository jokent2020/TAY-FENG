module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html",
  ],
  theme: {
    extend: {
      colors: {
        primary: "hsl(30, 20%, 95%)",
        accent: "hsl(30, 30%, 70%)",
        "accent-gold": "#C5A880",
        "stone-900": "#1c1917",
        "stone-100": "#f5f5f4",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        serif: ["Playfair Display", "serif"],
      },
    },
  },
  plugins: [],
};
