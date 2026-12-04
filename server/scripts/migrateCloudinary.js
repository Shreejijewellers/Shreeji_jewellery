import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnvFiles } from "../src/config/env.js";
import { readConfig } from "../src/config/index.js";
import { getDb, closeMongo, hasMongo } from "../src/infrastructure/mongo.js";
import {
  readCatalog,
  replaceCatalogue,
} from "../src/models/catalogueRepository.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const apply = args.includes("--apply");
const limitArg = args.find((arg) => arg.startsWith("--limit="));
const limit = limitArg ? Number(limitArg.slice("--limit=".length)) : Infinity;
const sourceFileArg = args.find((arg) => arg.startsWith("--source-file="));

if (args.includes("--help")) {
  console.log(
    [
      "Usage: node server/scripts/migrateCloudinary.js [--apply] [--limit=N] [--source-file=PATH]",
      "",
      "Dry-run by default: reads the catalogue and prints the migration plan.",
      "Use --source-file=PATH for an offline dry run against a catalogue JSON file.",
      "With --apply: downloads old images, uploads them to the new Cloudinary",
      "cloud with the same public IDs, verifies them, then updates MongoDB.",
      "",
      "Required for --apply:",
      "  CLOUDINARY_NEW_URL=cloudinary://API_KEY:API_SECRET@CLOUD_NAME",
    ].join("\n"),
  );
  process.exit(0);
}

if (limitArg && (!Number.isInteger(limit) || limit < 1)) {
  throw Error("--limit must be a positive integer");
}
if (apply && Number.isFinite(limit)) {
  throw Error("--limit is only supported for dry runs");
}

function isCloudinaryUrl(value) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname === "res.cloudinary.com" &&
      url.pathname.includes("/image/upload/") &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash
    );
  } catch {
    return false;
  }
}

function collectCloudinaryUrls(value, urls = new Set()) {
  if (!value) return urls;
  if (Array.isArray(value)) {
    for (const item of value) collectCloudinaryUrls(item, urls);
    return urls;
  }
  if (typeof value !== "object") return urls;
  for (const [key, item] of Object.entries(value)) {
    if (key === "url" && typeof item === "string" && isCloudinaryUrl(item)) {
      urls.add(item);
    } else {
      collectCloudinaryUrls(item, urls);
    }
  }
  return urls;
}

function replaceCloudinaryUrls(value, mapping) {
  if (!value) return value;
  if (Array.isArray(value)) {
    return value.map((item) => replaceCloudinaryUrls(item, mapping));
  }
  if (typeof value !== "object") return value;
  const output = {};
  for (const [key, item] of Object.entries(value)) {
    output[key] =
      key === "url" && typeof item === "string" && mapping.has(item)
        ? mapping.get(item)
        : replaceCloudinaryUrls(item, mapping);
  }
  return output;
}

function parseCloudinaryUrl(value) {
  const url = new URL(value);
  const marker = "/image/upload/";
  const markerIndex = url.pathname.indexOf(marker);
  if (markerIndex < 0) throw Error(`Unsupported Cloudinary URL: ${value}`);
  const oldCloud = url.pathname.split("/")[1];
  const rest = url.pathname.slice(markerIndex + marker.length);
  const segments = rest.split("/").filter(Boolean).map(decodeURIComponent);
  if (!segments.length) throw Error(`Unsupported Cloudinary URL: ${value}`);
  if (/^v\d+$/.test(segments[0])) segments.shift();
  const file = segments.pop();
  const dot = file.lastIndexOf(".");
  const format = dot > 0 ? file.slice(dot + 1) : "";
  const base = dot > 0 ? file.slice(0, dot) : file;
  const publicId = [...segments, base].join("/");
  if (!publicId) throw Error(`Unsupported Cloudinary URL: ${value}`);
  return { oldCloud, publicId, format };
}

function readNewCloud() {
  const raw = String(process.env.CLOUDINARY_NEW_URL || "").trim();
  if (raw) {
    const url = new URL(raw);
    if (url.protocol !== "cloudinary:") {
      throw Error("CLOUDINARY_NEW_URL must start with cloudinary://");
    }
    const cloudName = url.hostname;
    const apiKey = decodeURIComponent(url.username);
    const apiSecret = decodeURIComponent(url.password);
    if (!cloudName || !apiKey || !apiSecret) {
      throw Error("CLOUDINARY_NEW_URL must include API key, secret and cloud name");
    }
    return { cloudName, apiKey, apiSecret };
  }
  const cloudName = String(process.env.CLOUDINARY_NEW_CLOUD_NAME || "").trim();
  const apiKey = String(process.env.CLOUDINARY_NEW_API_KEY || "").trim();
  const apiSecret = String(process.env.CLOUDINARY_NEW_API_SECRET || "").trim();
  if (!cloudName || !apiKey || !apiSecret) {
    throw Error(
      "Set CLOUDINARY_NEW_URL or CLOUDINARY_NEW_CLOUD_NAME/API_KEY/API_SECRET",
    );
  }
  return { cloudName, apiKey, apiSecret };
}

async function downloadImage(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!response.ok) {
    throw Error(`Download failed (${response.status}): ${url}`);
  }
  const type = response.headers.get("content-type") || "";
  if (!type.startsWith("image/")) {
    throw Error(`Download is not an image (${type || "unknown"}): ${url}`);
  }
  return { buffer: Buffer.from(await response.arrayBuffer()), type };
}

async function uploadImage({ row, buffer, type, cloud, apiKey, apiSecret }) {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const params = {
    overwrite: "true",
    public_id: row.publicId,
    timestamp,
  };
  if (row.format) params.format = row.format;
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  const signature = crypto
    .createHash("sha1")
    .update(toSign + apiSecret)
    .digest("hex");
  const form = new FormData();
  for (const [key, value] of Object.entries(params)) form.append(key, value);
  form.append("api_key", apiKey);
  form.append("signature", signature);
  const filename = `${row.publicId.split("/").pop()}${row.format ? `.${row.format}` : ""}`;
  form.append("file", new Blob([buffer], { type }), filename);
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud)}/image/upload`,
    { method: "POST", body: form, signal: AbortSignal.timeout(120000) },
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw Error(data.error?.message || `Upload failed (${response.status})`);
  }
  if (!data.secure_url) throw Error("Cloudinary did not return secure_url");
  return data.secure_url;
}

async function verifyImage(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!response.ok) {
    throw Error(`Verification failed (${response.status}): ${url}`);
  }
  const type = response.headers.get("content-type") || "";
  if (!type.startsWith("image/")) {
    throw Error(`Verification is not an image (${type || "unknown"}): ${url}`);
  }
}

async function writeBackup(catalog) {
  const backupDir = path.resolve("/tmp/opencode");
  await fs.mkdir(backupDir, { recursive: true });
  const file = path.join(
    backupDir,
    `catalogue-before-cloudinary-${new Date().toISOString().replace(/[:.]/g, "-")}.json`,
  );
  await fs.writeFile(file, JSON.stringify(catalog, null, 2));
  return file;
}

async function run() {
  let db;
  let catalog;
  if (sourceFileArg) {
    if (apply) {
      throw Error("--source-file only supports dry runs; apply requires MongoDB.");
    }
    const file = path.resolve(sourceFileArg.slice("--source-file=".length));
    const raw = JSON.parse(await fs.readFile(file, "utf8"));
    catalog = { ...raw, revision: 0 };
    console.log(`Source file: ${file}`);
  } else {
    loadEnvFiles();
    const config = readConfig();
    if (!hasMongo(config)) throw Error("MONGODB_URI is required.");
    db = await getDb(config);
    catalog = await readCatalog(db);
  }
  const urls = [...collectCloudinaryUrls(catalog)];
  if (!urls.length) {
    console.log("No Cloudinary image URLs found in the catalogue.");
    return;
  }
  const rows = urls.map((url) => ({ url, ...parseCloudinaryUrl(url) }));
  const oldClouds = [...new Set(rows.map((row) => row.oldCloud))];
  console.log(`Catalogue image URLs: ${rows.length}`);
  console.log(`Source cloud(s): ${oldClouds.join(", ")}`);

  if (!apply) {
    console.log("Dry run only. No downloads, uploads or database writes.");
    for (const row of rows.slice(0, Math.min(limit, 10))) {
      console.log(
        `${row.url} -> public_id=${row.publicId}${row.format ? ` format=${row.format}` : ""}`,
      );
    }
    console.log(`${rows.length} URL(s) would be migrated.`);
    console.log(
      "Set CLOUDINARY_NEW_URL and re-run with --apply to perform the migration.",
    );
    return;
  }

  const cloud = readNewCloud();
  const targets = rows
    .filter((row) => row.oldCloud !== cloud.cloudName)
    .slice(0, limit);
  if (!targets.length) {
    console.log(`All catalogue images already use ${cloud.cloudName}.`);
    return;
  }
  const seen = new Map();
  for (const row of targets) {
    const existing = seen.get(row.publicId);
    if (existing && existing !== row.url) {
      throw Error(
        `Two source URLs map to the same public_id: ${existing} and ${row.url}`,
      );
    }
    seen.set(row.publicId, row.url);
  }

  const mapping = new Map(
    rows
      .filter((row) => row.oldCloud === cloud.cloudName)
      .map((row) => [row.url, row.url]),
  );
  for (const [index, row] of targets.entries()) {
    console.log(
      `[${index + 1}/${targets.length}] ${row.oldCloud}/${row.publicId}`,
    );
    const image = await downloadImage(row.url);
    const newUrl = await uploadImage({
      row,
      ...image,
      cloud: cloud.cloudName,
      apiKey: cloud.apiKey,
      apiSecret: cloud.apiSecret,
    });
    await verifyImage(newUrl);
    mapping.set(row.url, newUrl);
  }

  const updated = replaceCloudinaryUrls(catalog, mapping);
  const backup = await writeBackup(catalog);
  console.log(`Backup: ${backup}`);
  const result = await replaceCatalogue(db, updated, catalog.revision);
  console.log(
    `Migrated ${targets.length} image(s) to ${cloud.cloudName}; catalogue revision ${result.revision}.`,
  );
  console.log(
    `Update CLOUDINARY_CLOUD_NAME=${cloud.cloudName} and CLOUDINARY_UPLOAD_PRESET before restarting the app.`,
  );
}

run()
  .catch((error) => {
    console.error("Cloudinary migration failed: " + error.message);
    process.exitCode = 1;
  })
  .finally(() => closeMongo());
