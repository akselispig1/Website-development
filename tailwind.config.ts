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
        // Public restaurant sites read these from CSS variables set per-tenant,
        // so the AI/owner can retheme without touching code.
        brand: "var(--color-primary)",
        accent: "var(--color-accent)",
      },
      fontFamily: {
        site: "var(--font-family)",
      },
    },
  },
  plugins: [],
};

export default config;
