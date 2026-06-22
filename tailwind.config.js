/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Baloo 2"', "ui-rounded", "system-ui", "sans-serif"],
        sans: ['"Nunito"', "ui-rounded", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "Menlo", "monospace"],
      },
      colors: {
        ink: "#3b2f5c", // soft deep plum — friendlier than black
        paper: "#fff8ee", // warm cream
        brand: {
          50: "#f0fdfa",
          100: "#ccfbf1",
          200: "#99f6e4",
          300: "#5eead4",
          400: "#2dd4bf",
          500: "#14b8a6",
          600: "#0d9488",
        },
        sunny: { 300: "#ffe082", 400: "#ffd23f", 500: "#fbbf24", 600: "#f59e0b" },
        coral: { 300: "#ffb0a8", 400: "#ff8a80", 500: "#ff6b6b", 600: "#f4513f" },
        grape: { 300: "#d8b4fe", 400: "#c084fc", 500: "#a855f7", 600: "#9333ea" },
        sky: { 300: "#aee0ff", 400: "#6ec9ff", 500: "#36b3ff", 600: "#1d9bf0" },
      },
      boxShadow: {
        // Chunky "toy" offset shadow for buttons + cards.
        toy: "0 5px 0 0 rgba(59,47,92,0.18)",
        "toy-sm": "0 3px 0 0 rgba(59,47,92,0.16)",
        card: "0 14px 34px -16px rgba(59,47,92,0.35)",
      },
      borderRadius: {
        "4xl": "2rem",
      },
      keyframes: {
        "pulse-glow": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.4" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
        wiggle: {
          "0%, 100%": { transform: "rotate(-3deg)" },
          "50%": { transform: "rotate(3deg)" },
        },
        pop: {
          "0%": { transform: "scale(0.8)", opacity: "0" },
          "70%": { transform: "scale(1.05)" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
      },
      animation: {
        "pulse-glow": "pulse-glow 1.4s ease-in-out infinite",
        float: "float 3s ease-in-out infinite",
        wiggle: "wiggle 1.2s ease-in-out infinite",
        pop: "pop 0.35s cubic-bezier(0.34,1.56,0.64,1) both",
      },
    },
  },
  plugins: [],
};
