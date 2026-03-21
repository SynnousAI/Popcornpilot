/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}", "./public/index.html"],
  theme: {
    extend: {
      colors: {
        pp: {
          bg: "#0B1120",
          "bg-sec": "#111827",
          card: "#1E293B",
          "card-hover": "#273449",
          silver: "#C0C0C0",
          "silver-light": "#E8E8E8",
          blue: "#3B82F6",
          muted: "#94A3B8",
          "star-empty": "#334155",
          danger: "#64748B",
        },
      },
      fontFamily: {
        display: ['"Bebas Neue"', '"Oswald"', 'sans-serif'],
        body: ['"DM Sans"', '"Outfit"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
