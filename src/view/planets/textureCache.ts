/**
 * Cache das texturas procedurais dos planetas (#610).
 *
 * As texturas são determinísticas (sementes fixas), mas gerá-las ponto a ponto em JavaScript é a parte mais
 * lenta da montagem da cena. Cada camada pronta fica em memória, para a mesma página não gerar de novo, e no
 * IndexedDB da WebView, para a próxima WebView (voltar ao Cosmos, iniciar o foco, abrir o app de novo) ler em
 * vez de calcular. O registro leva a versão do pacote (`window.__orbityBundleHash`, gerada por
 * `scripts/build-planet-bundle.mjs`): qualquer mudança no código da cena invalida o cache inteiro.
 * Tudo aqui falha em silêncio: sem IndexedDB, as texturas só são geradas como antes.
 */

declare global {
  interface Window {
    __orbityBundleHash?: string;
  }
}

type StoredLayers = { version: string; layers: Uint8ClampedArray[] };

const DB_NAME = "orbity-planet-textures";
const STORE = "layers";
const memory = new Map<string, Uint8ClampedArray[]>();
const unsaved = new Set<string>();
let loading: Promise<void> | null = null;

function bundleVersion(): string | undefined {
  return typeof window === "undefined" ? undefined : window.__orbityBundleHash;
}

// Sem `try`: qualquer exceção do IndexedDB vira rejeição de promessa e cai no `.catch`, que segue sem cache
// (a View só trata erros desse jeito; ARCH-005).
function openDatabase(): Promise<IDBDatabase | null> {
  return new Promise<IDBDatabase | null>((resolve) => {
    if (typeof indexedDB === "undefined") {
      resolve(null);
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
  }).catch(() => null);
}

function readAll(db: IDBDatabase, version: string): Promise<void> {
  return new Promise<void>((resolve) => {
    const transaction = db.transaction(STORE, "readwrite");
    const cursor = transaction.objectStore(STORE).openCursor();
    cursor.onsuccess = () => {
      const current = cursor.result;
      if (!current) return;
      const value = current.value as Partial<StoredLayers> | undefined;
      if (value?.version === version && Array.isArray(value.layers)) {
        if (!memory.has(String(current.key))) memory.set(String(current.key), value.layers);
      } else {
        // Versão antiga do pacote: a textura pode ter mudado.
        current.delete();
      }
      current.continue();
    };
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => resolve();
    transaction.onabort = () => resolve();
  });
}

async function loadAll(version: string): Promise<void> {
  const db = await openDatabase();
  if (!db) return;
  await readAll(db, version)
    .catch(() => undefined)
    .finally(() => db.close());
}

/**
 * Lê as camadas salvas para a memória. Resolve no máximo em `timeoutMs`: um IndexedDB lento nunca segura a
 * cena mais do que gerar as texturas seguraria.
 */
export function loadTextureCache(timeoutMs: number): Promise<void> {
  const version = bundleVersion();
  if (!version) return Promise.resolve();
  loading ??= loadAll(version).catch(() => undefined);
  return Promise.race([loading, new Promise<void>((resolve) => setTimeout(resolve, timeoutMs))]);
}

/** Camadas já geradas para a chave, na memória desta página. */
export function cachedLayers(key: string, count: number, length: number): Uint8ClampedArray[] | undefined {
  const layers = memory.get(key);
  if (!layers || layers.length !== count || layers.some((layer) => layer.length !== length)) return undefined;
  return layers;
}

/** Guarda as camadas recém-geradas; vão para o IndexedDB em `persistTextureCache`. */
export function rememberLayers(key: string, layers: Uint8ClampedArray[]): void {
  memory.set(key, layers);
  unsaved.add(key);
}

/** Grava no IndexedDB as camadas geradas nesta página, sem esperar nem lançar. */
export function persistTextureCache(): void {
  const version = bundleVersion();
  if (!version || unsaved.size === 0) return;
  const keys = [...unsaved];
  unsaved.clear();
  void openDatabase()
    .then((db) => {
      if (!db) return;
      const transaction = db.transaction(STORE, "readwrite");
      const store = transaction.objectStore(STORE);
      transaction.oncomplete = () => db.close();
      transaction.onerror = () => db.close();
      transaction.onabort = () => db.close();
      for (const key of keys) {
        const layers = memory.get(key);
        if (layers) store.put({ version, layers } satisfies StoredLayers, key);
      }
    })
    .catch(() => undefined);
}

/** Só para testes: esquece o que está em memória. */
export function resetTextureCacheForTests(): void {
  memory.clear();
  unsaved.clear();
  loading = null;
}
