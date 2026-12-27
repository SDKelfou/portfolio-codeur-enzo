import { createHash } from "node:crypto";
import fs from "node:fs";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";
import { atBuild } from "./server/site.js";
import { TERMS_VALIDATED } from "./server/terms.js";

const online = process.env.VERCEL_ENV === "production";

/* Prix et phrases changés depuis la gestion. Sans base, ou en cas de panne, ceux du code. */
const content = await atBuild();

/* Les aperçus gardent leur nom quand on les refait, et les navigateurs les gardent une semaine :
   leur adresse porte donc l'empreinte du dossier, pour que chacun voie les nouveaux tout de suite. */
const hash = createHash("sha1");
for (const dir of ["public/projets", "public/styles"]) for (const f of fs.readdirSync(dir).sort()) if (f.endsWith(".webp")) hash.update(f).update(fs.readFileSync(`${dir}/${f}`));
const mark = hash.digest("hex").slice(0, 8);
const pictures: Plugin = {
  name: "pictures",
  enforce: "pre",
  transform: (code, id) => (/\/src\/.*\.tsx?$/.test(id) ? code.replace(/(\/(?:projets|styles)\/[^"'`\s]*\.webp)(?!\?)/g, `$1?v=${mark}`) : null),
};

export default defineConfig({
  plugins: [pictures, react(), tailwindcss()],
  ssr: { noExternal: true },
  define: {
    __LIVE__: JSON.stringify(content && { prices: content.prices, texts: content.texts }),
    __PREVIEW__: JSON.stringify(!online),
    __LEGAL_NEW__: JSON.stringify(TERMS_VALIDATED || !online),
    __LEGAL_DRAFT__: JSON.stringify(!TERMS_VALIDATED && !online),
  },
});
