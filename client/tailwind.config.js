import typography from "@tailwindcss/typography";

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        display: ["Plus Jakarta Sans", "Inter", "system-ui", "sans-serif"],
      },
      colors: {
        canvas: "#0B0F17",
        surface: {
          DEFAULT: "#111827",
          elevated: "#161F30",
        },
        brand: {
          DEFAULT: "#14B8A6",
          hover: "#0D9488",
          soft: "rgba(20, 184, 166, 0.12)",
        },
      },
    },
  },
  plugins: [typography],
};
