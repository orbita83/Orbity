#!/usr/bin/env node
/**
 * Teste de fumaça do Storybook (#403): abre cada história do build estático num Chromium e falha se
 * alguma mostrar a tela de erro do Storybook ou não terminar de renderizar. O `build-storybook` sozinho
 * não pega erros que só aparecem ao abrir a história (ex.: `require is not defined`).
 *
 * Uso: `npm run build-storybook && npm run test:storybook`. Pasta opcional: `node scripts/smoke-storybook.mjs <pasta>`.
 * Na primeira vez numa máquina, baixe o navegador: `npx playwright install chromium` (no Linux, com `--with-deps`).
 * O `npm ci` instala o pacote `playwright`, mas não o Chromium.
 */
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { availableParallelism } from "node:os";
import { extname, join, normalize, resolve, sep } from "node:path";
import { chromium } from "playwright";

const root = resolve(process.argv[2] ?? "storybook-static");
/** Tempo máximo para uma história terminar de renderizar. */
const STORY_TIMEOUT_MS = 15000;
/** Histórias abertas ao mesmo tempo, cada uma num contexto próprio do navegador. */
const PARALLEL_PAGES = Math.min(4, availableParallelism());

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
// Indexadas pela ordem das histórias, para o relatório não depender de qual página terminou antes.
const results = new Array(stories.length);
/**
 * Histórias com a tag `webgl` montam uma cena WebGL pesada (o planeta 3D do Cosmos) e abrem uma de cada
 * vez, depois das outras (#502). Sem GPU, como no CI, o WebGL roda em software num único processo de GPU,
 * que as páginas abertas em paralelo dividem: com quatro cenas na fila, cada história passava dos 15 s.
 */
const positions = stories.map((_, position) => position);
const usesWebGL = (position) => stories[position].tags?.includes("webgl") ?? false;
const parallelQueue = positions.filter((position) => !usesWebGL(position));
const webglQueue = positions.filter(usesWebGL);

async function openStories(queue) {
  const page = await browser.newPage({ viewport: { width: 412, height: 915 } });
  while (queue.length > 0) {
    const position = queue.shift();
    const story = stories[position];
    await page.goto(`${base}/iframe.html?id=${story.id}&viewMode=story`, { waitUntil: "load" });
    // Espera o ciclo da história terminar (renderização e play), não só o sb-show-main, que o Storybook
    // liga antes de o renderer acabar. Erros de carregamento aparecem pela tela de erro do <body>.
    const status = await page
      .waitForFunction(
        (storyId) => {
          if (document.body.classList.contains("sb-show-errordisplay")) return "error";
          const render = window.__STORYBOOK_PREVIEW__?.currentRender;
          if (!render || render.id !== storyId) return false;
          if (render.phase === "errored" || render.phase === "aborted") return "error";
          return render.phase === "finished" ? "ok" : false;
        },
        story.id,
        { timeout: STORY_TIMEOUT_MS },
      )
      .then((handle) => handle.jsonValue())
      .catch(() => "timeout");
    if (status !== "ok") {
      const message =
        status === "error"
          ? ((await page.locator("#error-message").textContent().catch(() => "")) ?? "").trim()
          : `não renderizou em ${STORY_TIMEOUT_MS / 1000} s`;
      results[position] = `${story.title} › ${story.name} (${story.id}): ${message}`;
    }
  }
  await page.close();
}

try {
  await Promise.all(Array.from({ length: PARALLEL_PAGES }, () => openStories(parallelQueue)));
  await openStories(webglQueue);
} finally {
  await browser.close();
  server.close();
}

const failures = results.filter(Boolean);
if (failures.length > 0) {
  console.error(`${failures.length} de ${stories.length} histórias falharam ao abrir:`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log(`As ${stories.length} histórias do Storybook abriram sem erro.`);
