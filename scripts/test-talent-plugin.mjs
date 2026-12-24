import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const json = (path) => JSON.parse(readFileSync(new URL(path, root), "utf8"));

const marketplace = json(".cursor-plugin/marketplace.json");
assert.deepEqual(marketplace.plugins.map((p) => p.name), ["ukraine-freelance-talent"]);

for (const entry of marketplace.plugins) {
  const base = `${entry.source}/`;
  const cursor = json(`${base}.cursor-plugin/plugin.json`);
  const portable = json(`${base}plugin.json`);
  assert.equal(cursor.name, entry.name);
  assert.equal(portable.name, entry.name);
  assert.equal(cursor.version, portable.version, "both manifests must carry the same version");
  assert.equal(cursor.description, portable.description);
  assert.ok(existsSync(new URL(base + cursor.logo, root)), "logo must be committed");
  const [server] = Object.values(cursor.mcpServers);
  const [portableServer] = Object.values(json(`${base}mcp.json`).mcpServers);
  assert.equal(server.url, portableServer.url, "both manifests must use the same server");
  assert.equal(server.headers, undefined, "the server needs no credentials");
  const skill = readFileSync(new URL(`${base}skills/find-freelancers/SKILL.md`, root), "utf8");
  assert.match(skill, /^---\r?\nname: find-freelancers\r?\ndescription: .+\r?\n---/);
}

console.log("talent plugin checks passed");
