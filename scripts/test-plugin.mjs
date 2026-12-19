import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";

const normalizeLineEndings = (text) => text.replace(/\r\n?/g, "\n");
const read = (path) => normalizeLineEndings(readFileSync(new URL(path, import.meta.url), "utf8"));
const pluginRoot = new URL("../plugins/freelancers-in-ua/", import.meta.url);
const pluginFile = (path) => new URL(path, pluginRoot);
const pluginRead = (path) => normalizeLineEndings(readFileSync(pluginFile(path), "utf8"));

const isHttps = (value) => {
  assert.equal(typeof value, "string", `${value} must be a string`);
  const url = new URL(value);
  assert.equal(url.protocol, "https:", `${value} must use HTTPS`);
  assert.equal(url.username, "", `${value} must not contain credentials`);
  assert.equal(url.password, "", `${value} must not contain credentials`);
  assert.equal(url.hash, "", `${value} must not contain a fragment`);
};

// --- portable plugin manifest ---------------------------------------------
const plugin = JSON.parse(pluginRead("plugin.json"));
assert.equal(plugin.$schema, "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json");
assert.match(plugin.name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
assert.ok(plugin.name.length <= 64);
assert.match(plugin.version, /^\d+\.\d+\.\d+$/);
assert.ok(plugin.description.length > 40 && plugin.description.length <= 4000);
assert.ok(plugin.author?.name && plugin.author.name.length <= 120);
assert.ok(plugin.author?.email);
isHttps(plugin.author?.url);
isHttps(plugin.homepage);
assert.ok(Array.isArray(plugin.keywords) && plugin.keywords.length <= 25);

const openai = plugin.extensions?.["com.openai"];
assert.ok(openai, "extensions.com.openai is required");
assert.equal(openai.apps, undefined, "public MCP submissions must not include apps/.app.json");
assert.equal(openai.hooks, undefined, "public plugin directory rejects lifecycle hooks");
assert.equal(existsSync(pluginFile("hooks")), false, "no hooks directory in public package");
assert.equal(existsSync(pluginFile(".app.json")), false, "no .app.json in public package");
assert.equal(existsSync(pluginFile(".codex-plugin")), false, "portable manifest is the single source of truth");

const ui = openai.interface;
assert.ok(ui, "extensions.com.openai.interface is required");
assert.ok(ui.displayName.length > 0 && ui.displayName.length <= 30);
assert.ok(ui.shortDescription.length > 0 && ui.shortDescription.length <= 30);
assert.ok(ui.longDescription.length > 80 && ui.longDescription.length <= 4000);
assert.ok(ui.developerName.length > 0 && ui.developerName.length <= 80);
assert.equal(ui.category, "Productivity");
assert.ok(Array.isArray(ui.capabilities) && ui.capabilities.length <= 20);
for (const capability of ui.capabilities) {
  assert.ok(typeof capability === "string" && capability.length > 0 && capability.length <= 120);
}
for (const key of ["websiteURL", "supportURL", "privacyPolicyURL", "termsOfServiceURL"]) {
  isHttps(ui[key]);
}
assert.equal(ui.websiteURL, "https://freelancers.in.ua/connectors");
assert.equal(ui.privacyPolicyURL, "https://freelancers.in.ua/privacy");
assert.equal(ui.termsOfServiceURL, "https://freelancers.in.ua/terms");
assert.ok(Array.isArray(ui.defaultPrompt) && ui.defaultPrompt.length <= 3);
for (const prompt of ui.defaultPrompt) {
  assert.ok(prompt.length > 0 && prompt.length <= 128);
}
assert.match(ui.brandColor, /^#[0-9A-Fa-f]{6}$/);

// Icons must be real square PNGs inside the package.
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
for (const key of ["composerIcon", "logo"]) {
  const path = ui[key];
  assert.ok(path.startsWith("./"), `${key} must be relative to the plugin root`);
  assert.equal(path.includes(".."), false);
  assert.ok(existsSync(pluginFile(path)), `${key} file ${path} must exist`);
  const bytes = readFileSync(pluginFile(path));
  assert.deepEqual(bytes.subarray(0, 8), PNG_MAGIC, `${path} must be a PNG`);
  assert.equal(bytes.readUInt32BE(16), bytes.readUInt32BE(20), `${path} must be square`);
  assert.ok(bytes.readUInt32BE(16) >= 48, `${path} must be at least 48px`);
}

// --- MCP server + OAuth ------------------------------------------------------
const mcp = JSON.parse(pluginRead("mcp.json"));
assert.equal(mcp.$schema, "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json");
const serverNames = Object.keys(mcp.mcpServers ?? {});
assert.deepEqual(serverNames, ["freelancers-in-ua"], "exactly one MCP server is allowed per plugin");
const server = mcp.mcpServers["freelancers-in-ua"];
assert.equal(server.type, "streamable-http");
assert.equal(server.url, "https://freelancers.in.ua/api/mcp");
assert.equal(server.headers, undefined, "public MCP submissions do not allow custom headers");
const auth = server.extensions?.["com.openai"]?.auth;
assert.ok(auth, "MCP OAuth config is required");
assert.equal(auth.type, "oauth");
assert.equal(auth.authorizationUrl, "https://freelancers.in.ua/oauth/authorize");
assert.equal(auth.tokenUrl, "https://freelancers.in.ua/api/oauth/token");
assert.equal(auth.registrationUrl, "https://freelancers.in.ua/api/oauth/register");
assert.deepEqual(auth.client, { mode: "dcr" });
assert.deepEqual(auth.baseScopes, ["mcp"]);
for (const value of [auth.authorizationUrl, auth.tokenUrl, auth.registrationUrl, server.url]) isHttps(value);
assert.doesNotMatch(pluginRead("mcp.json"), /client_secret|api[_-]?key|bearer_token/i);

// --- skills ------------------------------------------------------------------
const skillDirs = readdirSync(pluginFile("skills"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
assert.deepEqual(skillDirs, ["find-work", "get-started", "hire-freelancer", "update-profile"]);
for (const name of skillDirs) {
  const skill = pluginRead(`skills/${name}/SKILL.md`);
  const frontmatter = skill.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(frontmatter, `${name}/SKILL.md needs YAML frontmatter`);
  assert.match(frontmatter[1], new RegExp(`^name:\\s*${name}$`, "m"));
  assert.match(frontmatter[1], /^description:\s*.+/m);
  assert.ok(skill.length > 250, `${name}/SKILL.md is too short to guide a workflow`);
  const dependency = pluginRead(`skills/${name}/agents/openai.yaml`);
  assert.match(dependency, /value:\s*"freelancers-in-ua"/);
  assert.match(dependency, /url:\s*"https:\/\/freelancers\.in\.ua\/api\/mcp"/);
}
assert.match(pluginRead("skills/get-started/SKILL.md"), /whoami/);
assert.match(pluginRead("skills/hire-freelancer/SKILL.md"), /select_freelancer/);
assert.match(pluginRead("skills/hire-freelancer/SKILL.md"), /explicit confirmation/i);
assert.match(pluginRead("skills/find-work/SKILL.md"), /70%/);
assert.match(pluginRead("skills/update-profile/SKILL.md"), /update_my_profile/);
assert.match(pluginRead("skills/update-profile/SKILL.md"), /moderation/i);

// Onboarding skill points at an existing packaged skill.
assert.equal(openai.onboardingSkill, "./skills/get-started/SKILL.md");
assert.ok(existsSync(pluginFile(openai.onboardingSkill)));

// --- review metadata ---------------------------------------------------------
const review = openai.review;
assert.ok(review, "review metadata is required for the submission pack");
assert.ok(review.test_cases.positive.length >= 5, "five positive review cases are required");
assert.ok(review.test_cases.negative.length >= 3, "three negative review cases are required");
for (const testCase of review.test_cases.positive) {
  for (const field of ["description", "prompt", "tools_triggered", "expected_behavior"]) {
    assert.ok(testCase[field]?.trim(), `positive case is missing ${field}`);
  }
}
for (const testCase of review.test_cases.negative) {
  assert.ok(testCase.description?.trim() && testCase.prompt?.trim());
}
assert.equal(review.commerce, false);
assert.match(review.commerce_description, /does not process payments/i);
if (review.demo_recording_url) isHttps(review.demo_recording_url);
assert.ok(openai.publication?.release_notes?.trim());
const uk = openai.publication.translations?.["uk-UA"];
assert.ok(uk?.subtitle && uk.subtitle.length <= 30);
assert.ok(uk?.description && uk.description.length <= 4000);

// --- local Codex marketplace -------------------------------------------------
const marketplace = JSON.parse(read("../.agents/plugins/marketplace.json"));
assert.equal(marketplace.name, "freelancers-in-ua-local");
assert.equal(marketplace.plugins.length, 1);
const entry = marketplace.plugins[0];
assert.equal(entry.name, "freelancers-in-ua");
assert.equal(entry.source.source, "local");
assert.equal(entry.source.path, "./plugins/freelancers-in-ua");
assert.equal(entry.policy.installation, "AVAILABLE");
assert.equal(entry.policy.authentication, "ON_INSTALL");
assert.equal(entry.category, "Productivity");
assert.ok(existsSync(new URL(`../${entry.source.path.slice(2)}/plugin.json`, import.meta.url)));

// --- build script and committed ZIP -----------------------------------------
const pkg = JSON.parse(read("../package.json"));
assert.ok(pkg.scripts.test.includes("test:plugin"), "plugin checks run in npm test");
assert.ok(
  pkg.scripts["package:plugin"]?.includes("package-codex-plugin.mjs"),
  "package:plugin builds the submission ZIP",
);
assert.ok(existsSync(new URL("../scripts/package-codex-plugin.mjs", import.meta.url)));
const zipUrl = new URL(`../docs/openai-codex-plugin/freelancers-in-ua-plugin-${plugin.version}.zip`, import.meta.url);
assert.ok(existsSync(zipUrl), "the plugin ZIP must be built and committed");
const zip = readFileSync(zipUrl);
assert.deepEqual(zip.subarray(0, 4), Buffer.from([0x50, 0x4b, 0x03, 0x04]), "plugin archive must be a ZIP");

// --- repository policy files -------------------------------------------------
assert.match(read("../LICENSE"), /^MIT License/);
assert.match(read("../SECURITY.md"), /Report a vulnerability|security\/advisories\/new/);

console.log("plugin package checks passed");
