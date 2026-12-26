import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { TERMS_VALIDATED } from "./server/terms.js";

const online = process.env.VERCEL_ENV === "production";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  ssr: { noExternal: true },
  define: {
    __PREVIEW__: JSON.stringify(!online),
    __LEGAL_NEW__: JSON.stringify(TERMS_VALIDATED || !online),
    __LEGAL_DRAFT__: JSON.stringify(!TERMS_VALIDATED && !online),
  },
});
