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
        bg: {
          primary: "#0f1117",
          card: "#161822",
          hover: "#1c1e2e",
        },
        border: {
          DEFAULT: "#2a2d3a",
        },
        accent: {
          DEFAULT: "#7c6ef0",
          light: "#9d92f8",
          bg: "rgba(124, 110, 240, 0.12)",
        },
        positive: "#4ade80",
        negative: "#f87171",
        warning: "#fbbf24",
        info: "#38bdf8",
        text: {
          primary: "#e4e6f0",
          secondary: "#6b7084",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
