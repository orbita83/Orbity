const { afterAll, beforeAll, describe, expect, it } = require('@jest/globals');
const { execFileSync } = require('node:child_process');
const { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const path = require('node:path');

describe('checagem do bundle dos planetas', () => {
  let fixture;
  let output;
  let script;

  beforeAll(() => {
    const root = path.resolve(__dirname, '..');
    mkdirSync(path.join(root, '.dev'), { recursive: true });
    fixture = mkdtempSync(path.join(root, '.dev', 'planet-check-'));
    mkdirSync(path.join(fixture, 'scripts'));
    mkdirSync(path.join(fixture, 'src/view/planets'), { recursive: true });
    script = path.join(fixture, 'scripts/build-planet-bundle.mjs');
    output = path.join(fixture, 'src/view/planets/planetSceneHtml.ts');
    copyFileSync(path.join(root, 'scripts/build-planet-bundle.mjs'), script);
    writeFileSync(path.join(fixture, 'tsconfig.json'), '{}');
    writeFileSync(path.join(fixture, 'src/view/planets/planetWebEntry.ts'), 'console.log("planeta");');
    execFileSync(process.execPath, [script], { cwd: fixture, stdio: 'pipe' });
  });

  afterAll(() => {
    if (fixture) rmSync(fixture, { recursive: true, force: true });
  });

  it('aceita LF e CRLF sem reescrever o arquivo e rejeita conteúdo divergente', () => {
    const generated = readFileSync(output, 'utf8');
    for (const contents of [generated, generated.replace(/\n/g, '\r\n')]) {
      writeFileSync(output, contents);
      expect(() => execFileSync(process.execPath, [script, '--check'], { cwd: fixture, stdio: 'pipe' })).not.toThrow();
      expect(readFileSync(output, 'utf8')).toBe(contents);
    }
    writeFileSync(output, generated.replace('planeta', 'outro planeta'));
    expect(() => execFileSync(process.execPath, [script, '--check'], { cwd: fixture, stdio: 'pipe' })).toThrow();
    rmSync(output);
    expect(() => execFileSync(process.execPath, [script, '--check'], { cwd: fixture, stdio: 'pipe' })).toThrow();
  });
});
