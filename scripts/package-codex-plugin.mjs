/**
 * Packs plugins/freelancers-in-ua/ into the deterministic ZIP uploaded to the
 * OpenAI plugin directory. Text files are normalized to LF so a Windows
 * checkout and Linux produce the same archive.
 *
 * Run: npm run plugin:package
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pluginDir = path.join(root, "plugins", "freelancers-in-ua");
const manifest = JSON.parse(readFileSync(path.join(pluginDir, "plugin.json"), "utf8"));
const outDir = path.join(root, "docs", "openai-codex-plugin");
const outFile = path.join(outDir, `freelancers-in-ua-plugin-${manifest.version}.zip`);

const REQUIRED_PATHS = ["plugin.json", "mcp.json", "skills", "assets"];
const FORBIDDEN_PATH =
  /(^|\/)(\.env[^/]*|hooks|apps|\.app\.json|\.codex-plugin)(\/|$)|\.(pem|key)$/i;
const TEXT_EXTENSIONS = new Set([".json", ".md", ".txt", ".yaml", ".yml"]);

function listFiles(dir, prefix = "") {
  const files = [];
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      files.push(...listFiles(path.join(dir, entry.name), relative));
    } else if (entry.isFile()) {
      files.push(relative);
    }
  }
  return files;
}

for (const required of REQUIRED_PATHS) {
  if (!existsSync(path.join(pluginDir, required))) {
    throw new Error(`Missing plugin path: plugins/freelancers-in-ua/${required}`);
  }
}
if (!/^\d+\.\d+\.\d+$/.test(manifest.version)) {
  throw new Error(`Invalid plugin version: ${manifest.version}`);
}

const fileNames = listFiles(pluginDir).sort();
for (const name of fileNames) {
  if (FORBIDDEN_PATH.test(name)) {
    throw new Error(`Refusing to pack forbidden plugin file: ${name}`);
  }
}

function readEntry(name) {
  const data = readFileSync(path.join(pluginDir, ...name.split("/")));
  if (!TEXT_EXTENSIONS.has(path.extname(name).toLowerCase())) return data;
  return Buffer.from(data.toString("utf8").replace(/\r\n?/g, "\n"), "utf8");
}

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i += 1) {
  let c = i;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZip(files) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  // Fixed DOS timestamp keeps rebuilds byte-identical while the inputs are unchanged.
  const dosTime = 0;
  const dosDate = ((2026 - 1980) << 9) | (12 << 5) | 18;

  for (const { name, data } of files) {
    const nameBuffer = Buffer.from(name, "utf8");
    const compressed = deflateRawSync(data, { level: 9 });
    const crc = crc32(data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(dosTime, 10);
    local.writeUInt16LE(dosDate, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuffer.length, 26);
    local.writeUInt16LE(0, 28);
    localParts.push(local, nameBuffer, compressed);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(dosTime, 12);
    central.writeUInt16LE(dosDate, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuffer.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE((0o100644 << 16) >>> 0, 38);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, nameBuffer);

    offset += local.length + nameBuffer.length + compressed.length;
  }

  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, end]);
}

const entries = fileNames.map((name) => ({ name, data: readEntry(name) }));
const archive = buildZip(entries);
mkdirSync(outDir, { recursive: true });
writeFileSync(outFile, archive);
console.log(
  `Built ${path.relative(root, outFile)} (${archive.length} bytes, ${entries.length} files, v${manifest.version})`,
);
