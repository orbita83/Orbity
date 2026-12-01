const fs = require("node:fs");
const path = require("node:path");
const { describe, expect, test } = require("@jest/globals");

describe("Configuração de orientação do aplicativo", () => {
  test("mantém orientation=default em app.json para suportar retrato e paisagem (WCAG 1.3.4)", () => {
    const appJsonPath = path.resolve(__dirname, "..", "app.json");
    const config = JSON.parse(fs.readFileSync(appJsonPath, "utf8"));

    expect(config.expo.orientation).toBe("default");
  });
});
