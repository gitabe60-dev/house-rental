/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  "#eff6ff",
          100: "#dbeafe",
          200: "#bfdbfe",
          300: "#93c5fd",
          400: "#60a5fa",
          500: "#3b82f6",
          600: "#2563eb",
          700: "#1d4ed8",
          800: "#1e40af",
          900: "#1e3a8a",
        },
        accent: {
          50:  "#fdf4ff",
          100: "#fae8ff",
          500: "#a855f7",
          600: "#9333ea",
        },
        gold: {
          400: "#facc15",
          500: "#eab308",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 2px 15px -3px rgba(0,0,0,.07), 0 10px 20px -2px rgba(0,0,0,.04)",
        "card-hover": "0 10px 40px -10px rgba(37,99,235,.25)",
      },
      borderRadius: {
        xl:   "1rem",
        "2xl":"1.25rem",
        "3xl":"1.5rem",
      },
      animation: {
        float:  "float 3s ease-in-out infinite",
        fadeIn: "fadeIn 0.15s ease",
      },
      keyframes: {
        float:  { "0%,100%":{ transform:"translateY(0)" }, "50%":{ transform:"translateY(-8px)" } },
        fadeIn: { from:{ opacity:"0", transform:"translateY(-4px)" }, to:{ opacity:"1", transform:"translateY(0)" } },
      },
    },
  },
  plugins: [],
};
