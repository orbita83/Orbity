import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const esbuild = require("esbuild");

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const entryPoint = path.join(rootDir, "src/view/planets/planetWebEntry.ts");
const outputFile = path.join(rootDir, "src/view/planets/planetSceneHtml.ts");

async function buildBundle() {
  const result = await esbuild.build({
    entryPoints: [entryPoint],
    tsconfig: path.join(rootDir, "tsconfig.json"),
    bundle: true,
    format: "iife",
    platform: "browser",
    target: "es2020",
    minify: true,
    write: false,
    logLevel: "silent",
  });

  const rawJs = result.outputFiles[0].text.trim();
  // Versão do pacote: invalida o cache de texturas da WebView quando o código da cena muda (#610).
  const bundleHash = createHash("sha256").update(rawJs).digest("hex").slice(0, 16);
  const escapedJs = rawJs
    .replace(/<\/script/gi, "<\\/script")
    .replace(/<!--/g, "<\\!--");

  const html =
    '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/>' +
    '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"/>' +
    "<style>html,body,#root{width:100%;height:100%;margin:0;padding:0;overflow:hidden;background:transparent;}canvas{display:block;width:100%;height:100%;}</style>" +
    `</head><body><div id="root"></div><script>window.__orbityBundleHash="${bundleHash}";${escapedJs}</script></body></html>`;

  const contents =
    "// Gerado por scripts/build-planet-bundle.mjs — não edite manualmente.\n" +
    `export const PLANET_SCENE_HTML = ${JSON.stringify(html)};\n`;

  if (process.argv.includes("--check")) {
    const current = existsSync(outputFile) ? readFileSync(outputFile, "utf8").replace(/\r\n/g, "\n") : "";
    if (current !== contents) {
      console.error(
        "src/view/planets/planetSceneHtml.ts está desatualizado. Rode `npm run build:planet-scene`.",
      );
      process.exit(1);
    }
    console.log("Bundle HTML dos planetas está sincronizado.");
    return;
  }

  writeFileSync(outputFile, contents, "utf8");
  const kb = (Buffer.byteLength(contents, "utf8") / 1024).toFixed(1);
  console.log(`Bundle HTML dos planetas gerado em src/view/planets/planetSceneHtml.ts (${kb} KB).`);
}

await buildBundle();
