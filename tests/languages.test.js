import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const exists = (path) => existsSync(new URL(path, root));

/** Modules whose Italian copy differs on purpose, because it holds translated text.
 * Every other module under it/ must match the English one or re-export it. */
const TRANSLATED = new Set(["js/cycle.js", "js/icebreaker.js", "js/lab-themes.js", "js/lab.js"]);

const italianModules = readdirSync(new URL("it/", root), { recursive: true })
  .map((path) => path.replaceAll("\\", "/"))
  .filter((path) => path.endsWith(".js"))
  .sort();

/** The repo path a module specifier or script src points at, as the browser resolves it. */
const resolve = (specifier, from) => new URL(specifier, `https://site.test/${from}`).pathname.slice(1);

/** True if the module does nothing but re-export `target`. */
function onlyReexports(source, path, target) {
  const code = source.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
  const reexport = /export\s*(?:\*|\{[^}]*\})\s*from\s*["']([^"']+)["']\s*;?/g;
  const targets = [...code.matchAll(reexport)].map((match) => resolve(match[1], path));
  return targets.length > 0 && targets.every((t) => t === target) && code.replace(reexport, "").trim() === "";
}

const moduleScripts = (page) =>
  [...read(page).matchAll(/<script\b[^>]*\btype="module"[^>]*>/g)].map(([tag]) =>
    resolve(tag.match(/\bsrc="([^"]+)"/)[1], page),
  );

const sectionIds = (page) =>
  [...read(page).matchAll(/<section\b[^>]*>/g)].map(([tag]) => tag.match(/\sid="([^"]+)"/)?.[1]);

for (const path of italianModules.filter((path) => !TRANSLATED.has(path))) {
  test(`it/${path} is identical to ${path}, or shares it`, () => {
    assert.ok(exists(path), `${path} does not exist; if it/${path} holds translated text, add it to TRANSLATED`);
    const italian = read(`it/${path}`);
    assert.ok(
      italian === read(path) || onlyReexports(italian, `it/${path}`, path),
      `it/${path} is out of sync with ${path}; run: diff ${path} it/${path}`,
    );
  });
}

test("both pages load the same modules, translated or shared", () => {
  const english = moduleScripts("index.html");
  assert.ok(english.length > 0, "no module scripts found in index.html");
  assert.deepEqual(moduleScripts("it/index.html").map((path) => path.replace(/^it\//, "")), english);
});

test("every module the Italian page loads exists", () => {
  const queue = moduleScripts("it/index.html");
  const seen = new Set(queue);
  for (const path of queue) {
    assert.ok(exists(path), `${path} is loaded by the Italian page but does not exist`);
    for (const [, specifier] of read(path).matchAll(/^(?:import|export|\})[^"';]*["']([^"']+\.js)["']/gm)) {
      const target = resolve(specifier, path);
      if (!seen.has(target)) {
        seen.add(target);
        queue.push(target);
      }
    }
  }
});

test("both pages have the same sections, in the same order", () => {
  const english = sectionIds("index.html");
  assert.ok(english.length > 0, "no sections found in index.html");
  assert.ok(english.every(Boolean), "every section needs an id");
  assert.deepEqual(sectionIds("it/index.html"), english);
});
