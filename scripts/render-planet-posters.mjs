// Renderiza os pôsteres PNG (fundo transparente) dos planetas a partir do próprio modelo 3D.
// Uso: npm run build:planet-posters (precisa de Chrome ou Chromium; CHROME_BIN sobrepõe).
import { Buffer } from "node:buffer";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const esbuild = createRequire(import.meta.url)("esbuild");
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const workDir = mkdtempSync(path.join(tmpdir(), "orbity-posters-"));

const bundle = await esbuild.build({
  stdin: {
    contents: `
      import { worlds } from "@/model/entities/cosmos";
      import { renderPlanetPoster } from "./src/view/planets/mountPlanetCanvas";
      for (const world of worlds) {
        const node = document.createElement("pre");
        node.id = world.id;
        node.textContent = renderPlanetPoster(world, 768);
        document.body.appendChild(node);
      }`,
    resolveDir: rootDir,
    loader: "ts",
  },
  tsconfig: path.join(rootDir, "tsconfig.json"),
  bundle: true,
  format: "iife",
  write: false,
});

try {
  const page = path.join(workDir, "index.html");
  writeFileSync(page, `<!DOCTYPE html><body><script>${bundle.outputFiles[0].text.replace(/<\/script/gi, "<\\/script")}</script>`);
  const dom = execFileSync(process.env.CHROME_BIN ?? "google-chrome", [
    "--headless=new", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
    `--user-data-dir=${workDir}/profile`, "--virtual-time-budget=20000", "--dump-dom", pathToFileURL(page).href,
  ], { encoding: "utf8", maxBuffer: 128 * 1024 * 1024 });
  const posters = [...dom.matchAll(/<pre id="([\w-]+)">data:image\/png;base64,([^<]+)<\/pre>/g)];
  if (!posters.length) throw new Error("Nenhum pôster renderizado.");
  for (const [, id, base64] of posters) {
    const file = path.join(rootDir, "assets/cosmos", `${id}.png`);
    writeFileSync(file, Buffer.from(base64, "base64"));
    console.log(path.relative(rootDir, file));
  }
} finally {
  rmSync(workDir, { recursive: true, force: true });
}
