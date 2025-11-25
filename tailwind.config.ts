import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./providers/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        twitter: {
          blue: "#1DA1F2",
          darkBlue: "#1A91DA",
          lightBlue: "#EFF9FF",
          black: "#14171A",
          darkGray: "#657786",
          lightGray: "#AAB8C2",
          extraLightGray: "#E1E8ED",
          extraExtraLightGray: "#F5F8FA",
        },
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
