import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        amber: { 50: "#fff8e8", 100: "#ffedbd", 500: "#e99a18", 700: "#ad5f06" },
        teal: { 50: "#effaf7", 600: "#0d7665", 800: "#135247" },
        wine: {
          50: "#fff5f7",
          700: "#8f1d3e",
          900: "#4b0d20"
        }
      }
    }
  },
  plugins: []
};

export default config;
