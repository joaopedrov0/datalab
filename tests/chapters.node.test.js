// Verificações que valem para todos os capítulos interativos registrados.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const base = path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/modules/chapter/chapters");
const folders = readdirSync(base, { withFileTypes: true })
  .filter(entry => entry.isDirectory() && existsSync(path.join(base, entry.name, "index.js")))
  .map(entry => entry.name);

const specs = await Promise.all(folders.map(async folder => {
  const module = await import(pathToFileURL(path.join(base, folder, "index.js")));
  const factory = Object.keys(module).find(name => name.endsWith("Spec"));
  return { folder, spec: module[factory]() };
}));

// KaTeX não acusa erro quando recebe "\frac": lê como quebra de linha e desfigura a fórmula.
const mathSegments = html => html.match(/\$\$[\s\S]*?\$\$|\$[^$\n]+\$/g) || [];
const DOUBLED = String.fromCharCode(92, 92);
const hasDoubledCommand = segment => segment.split(DOUBLED).slice(1).some(rest => /^[a-zA-Z{}|]/.test(rest));

// A barra perdida num template literal ("\alpha" vira "alpha") também não gera erro no KaTeX.
const BARE_COMMAND = /(?<![\\A-Za-z])(alpha|beta|sigma|theta|lambda|Delta|frac|sqrt|sum_|mathbb|mathbf|operatorname|cdot|text\{)/;
const hasLostBackslash = segment => BARE_COMMAND.test(segment.replace(/\\(text|operatorname|mathrm|textbf)\{[^{}]*\}/g, ""));

for (const { folder, spec } of specs) {
  test(`capítulo ${folder}`, async (t) => {
    await t.test("tem estações com ids únicos e palcos terminados em -stage", () => {
      const stageIds = spec.stations.map(s => s.stage.match(/id="([a-z0-9-]+-stage)"/)?.[1]);
      assert.ok(spec.stations.length > 0 && stageIds.every(Boolean), stageIds.join());
      const ids = [...spec.stations.map(s => s.id), ...spec.stations.flatMap(s => [...(s.intro + s.stage).matchAll(/\sid="([^"$]+)"/g)].map(m => m[1]))];
      assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
    });

    await t.test("não tem comandos KaTeX com barra dupla", () => {
      const html = [spec.theory, ...spec.stations.map(s => s.intro + s.stage)].join("\n");
      assert.deepEqual(mathSegments(html).filter(hasDoubledCommand), []);
    });

    await t.test("não tem comandos KaTeX sem a barra", () => {
      const html = [spec.theory, ...spec.stations.map(s => s.intro + s.stage)].join("\n");
      assert.deepEqual(mathSegments(html).filter(hasLostBackslash), []);
    });

    await t.test("numera as seções da teoria em sequência", () => {
      const numbers = [...spec.theory.matchAll(/<h3[^>]*>\s*(\d+)\./g)].map(m => Number(m[1]));
      assert.ok(numbers.length > 0);
      assert.deepEqual(numbers, numbers.map((_, i) => i + 1));
    });
  });
}
