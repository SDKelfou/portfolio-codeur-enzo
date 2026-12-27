import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { atBuild } from "./server/site.js";
import { TERMS_VALIDATED } from "./server/terms.js";

const online = process.env.VERCEL_ENV === "production";

/* Prix et phrases changés depuis la gestion. Sans base, ou en cas de panne, ceux du code. */
const content = await atBuild();

export default defineConfig({
  plugins: [react(), tailwindcss()],
  ssr: { noExternal: true },
  define: {
    __LIVE__: JSON.stringify(content && { prices: content.prices, texts: content.texts }),
    __PREVIEW__: JSON.stringify(!online),
    __LEGAL_NEW__: JSON.stringify(TERMS_VALIDATED || !online),
    __LEGAL_DRAFT__: JSON.stringify(!TERMS_VALIDATED && !online),
  },
});
