import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{js,ts,tsx,jsx}"],
  theme: {
    colors: {
      transparent: "transparent",
      current: "currentColor",
      card: "#FFFCF6",
      paper: { 50: "#FBF7EF", 100: "#F5EEDF", 200: "#EADFC8", 300: "#DCCBA9" },
      ink: { 900: "#2A1F18", 700: "#4A3A2F", 600: "#5E4B3E", 500: "#76614F", 400: "#9C8774", 950: "#1C140F" },
      primary: { 50: "#FBF1EF", 100: "#F3DCD7", 200: "#E6B7AE", 500: "#9A3F33", 600: "#82302A", 700: "#6E2722", 800: "#561E1B", 900: "#431816" },
      accent: { 100: "#F4E6C4", 200: "#E9D3A0", 500: "#B8862F", 600: "#94702A", 700: "#7A5A1C" },
      olive: { 100: "#E3E8D3", 700: "#3F5A2E" },
      danger: { 100: "#F6DDD7", 700: "#A12A1F" },
      border: "var(--border)",
      input: "var(--input)",
      ring: "var(--ring)",
      background: "var(--background)",
      foreground: "var(--foreground)",
      muted: { DEFAULT: "var(--muted)", foreground: "var(--muted-foreground)" },
      secondary: { DEFAULT: "var(--secondary)", foreground: "var(--secondary-foreground)" },
      destructive: { DEFAULT: "var(--destructive)", foreground: "var(--destructive-foreground)" },
      popover: { DEFAULT: "var(--popover)", foreground: "var(--popover-foreground)" },
    },
    extend: {
      fontFamily: {
        display: ['"Playfair Display"', "Georgia", "serif"],
        serif: ['"Source Serif 4"', "Georgia", "serif"],
        mono: ['"Source Code Pro"', "monospace"],
      },
      fontSize: { xs: "0.8125rem", sm: "0.9375rem", base: "1.0625rem" },
      boxShadow: { float: "0 1px 2px rgb(42 31 24 / .08), 0 8px 24px rgb(42 31 24 / .10)" },
      borderRadius: { DEFAULT: "var(--radius)" },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
