import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#05080f",
          900: "#0a101d",
          850: "#0f1726",
          800: "#141f33",
          700: "#1e2d47",
        },
        signal: {
          DEFAULT: "#38f0c8",
          dim: "#1fbfa0",
        },
        amber: {
          signal: "#f59e0b",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        glow: "0 0 36px -10px rgba(56, 240, 200, 0.35)",
        panel: "0 12px 32px -12px rgba(0, 0, 0, 0.65), inset 0 1px 0 0 rgba(255, 255, 255, 0.04)",
      },
      backgroundImage: {
        "grid-fade":
          "linear-gradient(rgba(148,163,184,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.045) 1px, transparent 1px)",
        "noc-dots":
          "radial-gradient(rgba(148, 163, 184, 0.14) 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
};

export default config;
