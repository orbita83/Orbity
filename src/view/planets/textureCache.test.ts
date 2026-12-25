import {
  cachedLayers,
  loadTextureCache,
  persistTextureCache,
  rememberLayers,
  resetTextureCacheForTests,
} from "@/view/planets/textureCache";

describe("cache das texturas dos planetas (#610)", () => {
  afterEach(() => {
    resetTextureCacheForTests();
    delete window.__orbityBundleHash;
  });

  it("devolve as camadas já pintadas só quando a quantidade e o tamanho batem", () => {
    const layers = [new Uint8ClampedArray(8), new Uint8ClampedArray(8)];
    rememberLayers("rocky", layers);

    expect(cachedLayers("rocky", 2, 8)).toBe(layers);
    expect(cachedLayers("rocky", 3, 8)).toBeUndefined();
    expect(cachedLayers("rocky", 2, 16)).toBeUndefined();
    expect(cachedLayers("gas", 1, 8)).toBeUndefined();
  });

  it("sem a versão do pacote ou sem IndexedDB, carregar e gravar não esperam nem lançam", async () => {
    await expect(loadTextureCache(50)).resolves.toBeUndefined();
    window.__orbityBundleHash = "abc";
    await expect(loadTextureCache(50)).resolves.toBeUndefined();
    rememberLayers("ocean", [new Uint8ClampedArray(4)]);
    expect(() => persistTextureCache()).not.toThrow();
  });
});
