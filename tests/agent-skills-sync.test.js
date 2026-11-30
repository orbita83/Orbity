const { describe, expect, test } = require("@jest/globals");
const fs = require("node:fs");
const path = require("node:path");

// As skills do repositório existem em duas pastas com conteúdo idêntico (AGENTS.md, Seção 6):
// .claude/skills/ para o Claude Code e .agents/skills/ para o Antigravity e outros agentes.
const root = path.resolve(__dirname, "..");
const claudeSkills = path.join(root, ".claude", "skills");
const agentsSkills = path.join(root, ".agents", "skills");

function listFiles(dir, base = dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? listFiles(full, base) : [path.relative(base, full).split(path.sep).join("/")];
    })
    .sort();
}

// Normaliza o fim de linha para o teste não falhar só por causa do core.autocrlf no Windows.
function read(file) {
  return fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
}

function frontmatter(content) {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(content);
  if (!match) return null;
  return Object.fromEntries(
    match[1]
      .split("\n")
      .map((line) => /^([a-z-]+):\s*(.+)$/.exec(line))
      .filter(Boolean)
      .map(([, key, value]) => [key, value.trim()]),
  );
}

describe("skills do repositório", () => {
  const claudeFiles = listFiles(claudeSkills);
  const agentsFiles = listFiles(agentsSkills);

  test("existem nas duas pastas", () => {
    expect(claudeFiles.length).toBeGreaterThan(0);
    expect(agentsFiles.length).toBeGreaterThan(0);
  });

  test(".claude/skills e .agents/skills têm os mesmos arquivos", () => {
    expect(agentsFiles).toEqual(claudeFiles);
  });

  test.each(claudeFiles)("%s tem o mesmo conteúdo nas duas pastas", (file) => {
    expect(read(path.join(agentsSkills, file))).toBe(read(path.join(claudeSkills, file)));
  });

  const skillFiles = claudeFiles.filter((file) => file.endsWith("/SKILL.md"));

  test.each(skillFiles)("%s declara name igual ao nome da pasta e uma description", (file) => {
    const meta = frontmatter(read(path.join(claudeSkills, file)));
    expect(meta).not.toBeNull();
    expect(meta.name).toBe(file.split("/")[0]);
    expect(meta.description?.length ?? 0).toBeGreaterThan(0);
  });
});
