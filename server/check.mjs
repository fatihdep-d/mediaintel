// Self-contained regression checks. Use a new local store, never live credentials.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
const home = fs.mkdtempSync(path.join(os.tmpdir(), "mi-test-")) + path.sep;
process.env.MI_LOCAL = "1";
process.env.MI_TEST_DIR = home;
const { execute, backup } = await import("./store.mjs");
const php = (src, input = "") =>
  execFileSync("php", ["-r", src], { input, encoding: "utf8" });
const password = randomBytes(20).toString("hex");
const hash = php(
  "echo password_hash(stream_get_contents(STDIN),PASSWORD_BCRYPT);",
  password,
);
const read = async (cookie, id = 0, path = "/ruang/tulis") =>
  (await execute({ method: "GET", cookie, path, article: 0, id })).db;
const write = (cookie, data) =>
  execute({ method: "POST", cookie, data, ip: "local", path: "/api" });
try {
  await execute({ method: "TICK", initial: { admin: hash, redaksi: hash } });
  const login = (role) =>
    write("", { op: "login", role, login: role, password });
  const a = (await login("admin")).cookie,
    r = (await login("redaksi")).cookie;
  assert.ok(a && r);
  assert.equal((await write(r, { op: "settings", tag: "x" })).status, 403);
  const item = {
    op: "save",
    channel: 1,
    title: "Agenda",
    body: "Berita uji penerbitan dua tahap dan cadangan.",
  };
  await write(r, { ...item, action: "Tinjauan" });
  const { id } = (await read(a)).stories[0];
  await write(a, { ...item, id, version: 1, action: "Terbit" });
  await write(a, { ...item, id, version: 2, action: "Draf", title: "Revisi" });
  assert.equal(
    (await write(a, { ...item, id, version: 2, action: "Draf" })).status,
    409,
  );
  const publicStory = (await read("", 0, "/")).stories.find((s) => s.id === id);
  assert.equal(publicStory.title, "Agenda");
  assert.equal(publicStory.versions, undefined);
  const when = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16);
  await write(a, { ...item, action: "Terjadwal", when, title: "Terjadwal" });
  const sqlite = home + "newsroom.sqlite";
  php(
    " $pdo=new PDO('sqlite:'.stream_get_contents(STDIN)); $pdo->exec(\"UPDATE items SET payload=json_set(payload,'$.time',1) WHERE kind='stories' AND json_extract(payload,'$.status')='Terjadwal'\");",
    sqlite,
  );
  await execute({ method: "TICK" });
  assert.ok(
    (await read("", 0, "/")).stories.some(
      (s) => s.title === "Terjadwal" && s.status === "Terbit",
    ),
  );
  await backup();
  const copy = fs.readdirSync(home).find((x) => x.startsWith("backup-"));
  assert.ok(copy);
  const account = { op: "account", current: password, name: "Editor" };
  await write(a, { ...account, action: "setup" });
  const key = (await read(a, 0, "/ruang/akun")).setup;
  assert.ok(key);
  const code = php(
    String.raw`require "backend/vendor/autoload.php";echo (new PragmaRX\Google2FA\Google2FA)->getCurrentOtp(stream_get_contents(STDIN));`,
    key,
  );
  const enabled = await write(a, { ...account, action: "enable", code });
  assert.ok(enabled.message, enabled.error);
  assert.equal((await read(a)).otp, true);
  assert.equal((await login("admin")).status, 401);
  fs.copyFileSync(home + copy, sqlite);
  assert.equal((await read(a)).otp, false);
  assert.equal(
    (await read(a, id)).stories.find((s) => s.id === id).title,
    "Revisi",
  );
  console.log(
    "OK: roles, review, draft isolation, version check, scheduled post, 2FA, local backup restore",
  );
} finally {
  for (const name of fs.readdirSync(home)) fs.unlinkSync(home + name);
  fs.rmdirSync(home);
}
