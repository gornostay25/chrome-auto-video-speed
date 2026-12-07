import { $ } from "bun";
import manifest from "../extension/manifest.json";

const root = new URL("..", import.meta.url).pathname;
const outDir = `${root}/dist/extension`;

await $`rm -rf ${outDir}`;
await $`mkdir -p ${outDir}/content ${outDir}/background ${outDir}/options ${outDir}/popup`;

await Bun.build({
  entrypoints: [`${root}/src/content/video.ts`],
  outdir: `${outDir}/content`,
  target: "browser",
  format: "iife",
  minify: true,
});

await Bun.build({
  entrypoints: [`${root}/src/background/service-worker.ts`],
  outdir: `${outDir}/background`,
  target: "browser",
  format: "iife",
  minify: true,
});

await Bun.build({
  entrypoints: [`${root}/src/options/options.ts`],
  outdir: `${outDir}/options`,
  target: "browser",
  format: "iife",
  minify: true,
});

await Bun.build({
  entrypoints: [`${root}/src/popup/popup.ts`],
  outdir: `${outDir}/popup`,
  target: "browser",
  format: "iife",
  minify: true,
});

await Bun.write(
  `${outDir}/options/options.html`,
  await Bun.file(`${root}/src/options/options.html`).text(),
);

await Bun.write(
  `${outDir}/popup/popup.html`,
  await Bun.file(`${root}/src/popup/popup.html`).text(),
);

await Bun.write(`${outDir}/manifest.json`, JSON.stringify(manifest, null, 2));

console.log(`Built extension → ${outDir}`);