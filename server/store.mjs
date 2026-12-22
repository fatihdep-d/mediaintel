import { getStore } from "@netlify/blobs";
import fs from "node:fs";
import { gunzipSync } from "node:zlib";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import os from "node:os";
import path from "node:path";

const local = process.env.MI_LOCAL === "1";
const gdFlags = local && process.platform === "win32" &&
  !execFileSync("php", ["-m"], {encoding: "utf8"}).split(/\r?\n/).includes("gd")
  ? ["-d", "extension=gd"] : [];
function run(data, db) {
  const executable = local ? "php" : path.join(os.tmpdir(), "mi-php-8423");
  if (!local && !fs.existsSync(executable))
    fs.writeFileSync(
      executable,
      gunzipSync(fs.readFileSync("runtime-files/php.gz")),
      { mode: 0o700 },
    );
  return JSON.parse(
    execFileSync(
      executable,
      [...gdFlags,
        "-d", "display_errors=stderr", "backend/edition.php", db],
      {
        input: JSON.stringify(data),
        maxBuffer: 12000000,
        timeout: 18000,
        env: {
          PATH: process.env.PATH,
          LANG: "C",
          HOME: os.tmpdir(),
          SystemRoot: process.env.SystemRoot || "",
        },
      },
    ),
  );
}
// Each invocation receives an isolated snapshot. Retry against the latest
// revision if another request won the conditional write.
const key = "newsroom.sqlite";
export function storage() {
  if (!local)
    return getStore({ name: "mediaintel-editorial-v1", consistency: "strong" });
  const home = process.env.MI_TEST_DIR || ".runtime/local/";
  fs.mkdirSync(home, { recursive: true });
  return {
    async getWithMetadata(k) {
      if (!fs.existsSync(home + k)) return null;
      return {
        data: fs.readFileSync(home + k),
        etag: String(fs.statSync(home + k).mtimeMs),
      };
    },
    async set(k, b) {
      fs.writeFileSync(home + k, b);
      return { modified: true };
    },
    async get(k) {
      return fs.existsSync(home + k) ? fs.readFileSync(home + k) : null;
    },
  };
}
export async function execute(input) {
  const store = storage();
  for (let attempt = 0; attempt < 5; attempt++) {
    const file = path.join(os.tmpdir(), randomUUID() + ".sqlite");
    try {
      const record = await store.getWithMetadata(key, { type: "arrayBuffer" });
      if (record)
        fs.writeFileSync(file, Buffer.from(record.data), { mode: 0o600 });
      else if (local && !input.initial && fs.existsSync(".runtime/first.json"))
        input.initial = JSON.parse(
          fs.readFileSync(".runtime/first.json", "utf8"),
        );
      else if (!local && fs.existsSync("runtime-files/first.json"))
        input.initial = JSON.parse(
          fs.readFileSync("runtime-files/first.json", "utf8"),
        );
      const { media, changed, ...result } = run(input, file);
      if (changed) {
        const bytes = fs.readFileSync(file);
        for (const [id, encoded] of Object.entries(media))
          await store.set(id, new Uint8Array(Buffer.from(encoded, "base64")), {
            onlyIfNew: true,
          });
        const res = await store.set(
          key,
          new Uint8Array(bytes),
          record ? { onlyIfMatch: record.etag } : { onlyIfNew: true },
        );
        if (!res.modified) continue;
      }
      return result;
    } finally {
      fs.rmSync(file, { force: true });
    }
  }
  throw Error("Concurrent updates");
}
export async function backup() {
  const store = storage();
  const data = await store.get(key, { type: "arrayBuffer" });
  if (data)
    await store.set(
      "backup-" + new Date().getUTCDate() + ".sqlite",
      new Uint8Array(data),
    );
}
