#!/usr/bin/env node
/**
 * Teste de fumaça do Storybook (#403): abre cada história do build estático num Chromium e falha se
 * alguma mostrar a tela de erro do Storybook ou não terminar de renderizar. O `build-storybook` sozinho
 * não pega erros que só aparecem ao abrir a história (ex.: `require is not defined`).
 *
 * Uso: `npm run build-storybook && npm run test:storybook`. Pasta opcional: `node scripts/smoke-storybook.mjs <pasta>`.
 */
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";
import { chromium } from "playwright";

const root = resolve(process.argv[2] ?? "storybook-static");
/** Tempo máximo para uma história terminar de renderizar. */
const STORY_TIMEOUT_MS = 15000;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".wasm": "application/wasm",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".ttf": "font/ttf",
};

if (!existsSync(join(root, "index.json"))) {
  console.error(`Build do Storybook não encontrado em ${root}. Rode "npm run build-storybook" antes.`);
  process.exit(1);
}

const server = createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
  const file = normalize(join(root, path === "/" ? "index.html" : path));
  if (!file.startsWith(root + sep) || !existsSync(file) || !statSync(file).isFile()) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { "Content-Type": MIME[extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(response);
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const address = server.address();
const base = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`;

const index = await (await fetch(`${base}/index.json`)).json();
const stories = Object.values(index.entries).filter((entry) => entry.type === "story");

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 412, height: 915 } });
const failures = [];

try {
  for (const story of stories) {
    await page.goto(`${base}/iframe.html?id=${story.id}&viewMode=story`, { waitUntil: "load" });
    // O Storybook marca o <body> com sb-show-main quando a história renderiza e sb-show-errordisplay quando falha.
    const status = await page
      .waitForFunction(
        () => {
          const { classList } = document.body;
          if (classList.contains("sb-show-errordisplay")) return "error";
          if (classList.contains("sb-show-main")) return "ok";
          return false;
        },
        undefined,
        { timeout: STORY_TIMEOUT_MS },
      )
      .then((handle) => handle.jsonValue())
      .catch(() => "timeout");
    if (status !== "ok") {
      const message =
        status === "error"
          ? ((await page.locator("#error-message").textContent().catch(() => "")) ?? "").trim()
          : `não renderizou em ${STORY_TIMEOUT_MS / 1000} s`;
      failures.push(`${story.title} › ${story.name} (${story.id}): ${message}`);
    }
  }
} finally {
  await browser.close();
  server.close();
}

if (failures.length > 0) {
  console.error(`${failures.length} de ${stories.length} histórias falharam ao abrir:`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log(`As ${stories.length} histórias do Storybook abriram sem erro.`);
