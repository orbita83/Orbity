import { execFileSync } from "node:child_process";
import path from "node:path";
import { PLANET_SCENE_HTML } from "@/view/planets/planetSceneHtml";

describe("planetSceneHtml", () => {
  it("contém HTML autocontido válido sem dependências de Expo DOM ou URLs externas", () => {
    expect(PLANET_SCENE_HTML.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(PLANET_SCENE_HTML).toContain('<div id="root"></div>');

    const scriptClosings = PLANET_SCENE_HTML.match(/<\/script/gi) ?? [];
    expect(scriptClosings).toHaveLength(1);
    expect(PLANET_SCENE_HTML.endsWith("</script></body></html>")).toBe(true);

    expect(PLANET_SCENE_HTML).not.toContain("injectedObjectJson");
    expect(PLANET_SCENE_HTML).not.toContain("$$EXPO_DOM_HOST_OS");

    const externalUrls = (PLANET_SCENE_HTML.match(/https?:\/\/[^\s"'\\<>]+/gi) ?? []).filter(
      (url) => url !== "http://www.w3.org/1999/xhtml",
    );
    expect(externalUrls).toEqual([]);
  });

  it("permanece sincronizado com os fontes via build-planet-bundle.mjs --check", () => {
    const rootDir = path.resolve(__dirname, "../../..");
    const scriptPath = path.join(rootDir, "scripts/build-planet-bundle.mjs");

    expect(() =>
      execFileSync(process.execPath, [scriptPath, "--check"], {
        cwd: rootDir,
        encoding: "utf8",
      }),
    ).not.toThrow();
  });
});
