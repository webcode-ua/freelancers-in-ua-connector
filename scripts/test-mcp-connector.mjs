import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MCP_TOOL_SPECS, findToolSpec, toolsForRole } from "../src/lib/mcp/tool-catalog.ts";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

// --- Tool catalogue: directory rules -----------------------------------------
const names = new Set();
for (const tool of MCP_TOOL_SPECS) {
  assert.ok(!names.has(tool.name), `duplicate tool name ${tool.name}`);
  names.add(tool.name);
  assert.ok(tool.name.length <= 64, `${tool.name} is longer than 64 characters`);
  assert.match(tool.name, /^[a-z][a-z0-9_]*$/, `${tool.name} must be a snake_case name`);
  assert.ok(tool.title.trim().length > 0, `${tool.name} needs a title`);
  assert.ok(tool.description.trim().length > 40, `${tool.name} needs a useful description`);
  assert.ok(tool.annotations?.title?.trim(), `${tool.name} needs annotations.title`);
  assert.ok(
    typeof tool.annotations.readOnlyHint === "boolean" || typeof tool.annotations.destructiveHint === "boolean",
    `${tool.name} must state readOnlyHint or destructiveHint`
  );
  assert.equal(tool.inputSchema?.type, "object", `${tool.name} needs an object input schema`);
  assert.ok(Array.isArray(tool.roles) && tool.roles.length > 0, `${tool.name} must list its roles`);
}

// No catch-all: each tool is either read-only or a specific write.
const readOnly = MCP_TOOL_SPECS.filter((tool) => tool.annotations.readOnlyHint === true);
assert.ok(readOnly.length >= 5, "read-only tools are the majority");

// Role split, as promised in the connector documentation.
const employerTools = toolsForRole("employer").map((tool) => tool.name).sort();
const freelancerTools = toolsForRole("freelancer").map((tool) => tool.name).sort();
assert.deepEqual(employerTools, [
  "create_job",
  "get_job",
  "list_job_proposals",
  "list_my_jobs",
  "search_jobs",
  "select_freelancer",
  "whoami",
]);
assert.deepEqual(freelancerTools, [
  "get_job",
  "get_my_profile",
  "list_my_proposals",
  "search_jobs",
  "submit_proposal",
  "update_my_profile",
  "whoami",
]);
assert.equal(findToolSpec("select_freelancer")?.annotations.destructiveHint, true);
assert.equal(findToolSpec("create_job")?.annotations.readOnlyHint, false);
assert.equal(findToolSpec("submit_proposal")?.annotations.readOnlyHint, false);
assert.match(findToolSpec("submit_proposal")?.description ?? "", /70%/);
assert.match(findToolSpec("submit_proposal")?.description ?? "", /update_my_profile/);
assert.match(findToolSpec("whoami")?.description ?? "", /Викликайте першим/);
assert.equal(findToolSpec("get_my_profile")?.annotations.readOnlyHint, true);
assert.equal(findToolSpec("update_my_profile")?.annotations.readOnlyHint, false);
assert.match(findToolSpec("update_my_profile")?.description ?? "", /адміністратором/);
assert.match(findToolSpec("update_my_profile")?.description ?? "", /custom_skills/);
assert.match(findToolSpec("get_my_profile")?.description ?? "", /skill_query/);
assert.equal(findToolSpec("nope"), undefined);

// --- Standalone modules ------------------------------------------------------
for (const file of ["tool-catalog.ts", "oauth-rules.ts", "rate-limit.ts"]) {
  const source = read(`../src/lib/mcp/${file}`);
  assert.doesNotMatch(source, /from\s+["']@\//, `${file} must not import app modules via @/ aliases`);
  assert.doesNotMatch(source, /from\s+["'](?:next|react)/, `${file} must stay framework-free`);
}

// --- Documentation stays in sync ---------------------------------------------
const readme = read("../README.md");
for (const tool of MCP_TOOL_SPECS) {
  assert.ok(readme.includes(`\`${tool.name}\``), `README must document the ${tool.name} tool`);
}

console.log("mcp tool catalog checks passed");
