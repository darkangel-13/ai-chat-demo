import { defineConfig } from "windicss/helpers";

export default defineConfig({
  // 扫描范围：确保动态拼接的类名也能被生成
  extract: {
    include: ["index.html", "src/**/*.{vue,ts,tsx,js,jsx,html}"],
  },
  // 暗色基于 class（预留），当前默认亮色
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#4f7cff",
          dark: "#3a63d8",
        },
      },
      maxWidth: {
        chat: "48rem",
      },
    },
  },
  shortcuts: {
    "flex-center": "flex items-center justify-center",
    "btn-ghost":
      "px-3 py-1.5 rounded-md text-sm text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer",
  },
});
