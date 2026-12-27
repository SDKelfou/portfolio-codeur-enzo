import { build, context } from "esbuild";

const options = {
  entryPoints: ["src/main.js"],
  outfile: "../../public/exemples/nadir/nadir.js",
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2022",
  legalComments: "none",
};

if (process.argv.includes("--watch")) {
  const ctx = await context(options);
  await ctx.watch();
} else {
  await build(options);
}
