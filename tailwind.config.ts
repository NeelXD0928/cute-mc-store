import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Dark background surfaces (near-black with a plum tint).
        surface: {
          950: "#0a0610",
          900: "#110a19",
          850: "#160d20",
          800: "#1d1129",
          700: "#2a1839",
        },
        // Text colours (white with a soft pink tint, readable on dark).
        ink: {
          900: "#fff5fa",
          800: "#f7e4ef",
          700: "#e6c8da",
          600: "#c8a2b9",
          500: "#a7839a",
          400: "#85667a",
        },
        // Translucent pink lines and tints for borders, dividers and soft fills.
        line: {
          soft: "rgb(244 114 182 / 0.10)",
          DEFAULT: "rgb(244 114 182 / 0.18)",
          strong: "rgb(244 114 182 / 0.32)",
        },
        tint: {
          50: "rgb(244 114 182 / 0.06)",
          100: "rgb(244 114 182 / 0.12)",
          200: "rgb(244 114 182 / 0.20)",
        },
        accent: "rgb(var(--accent-rgb) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-rajdhani)", "var(--font-inter)", "ui-sans-serif", "sans-serif"],
      },
      animation: {
        "pulse-slow": "pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "shimmer": "shimmer 2.8s linear infinite",
        "float": "float 6s ease-in-out infinite",
      },
      keyframes: {
        shimmer: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-6px)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
