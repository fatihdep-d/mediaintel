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
  const otp = (key) =>
    php(
      String.raw`require "backend/vendor/autoload.php"; echo (new PragmaRX\Google2FA\Google2FA)->getCurrentOtp(stream_get_contents(STDIN));`,
      key,
    );
  const enroll = async (role) => {
    const pending = (await login(role)).cookie;
    const profile = await read(pending, 0, "/ruang/akun");
    assert.ok(profile.mustSecure && profile.setup);
    assert.equal(
      (await write(pending, { op: "save", action: "Draf" })).status,
      403,
    );
    const pass = randomBytes(22).toString("hex");
    const result = await write(pending, {
      op: "account",
      action: "enable",
      name: role,
      current: password,
      password: pass,
      code: otp(profile.setup),
    });
    assert.ok(result.cookie && result.recovery, result.error);
    assert.equal((await read(pending)).uid, null);
    assert.equal((await login(role)).status, 401);
    return { ...result, pass, key: profile.setup };
  };
  const administrator = await enroll("admin"),
    writer = await enroll("redaksi");
  const a = administrator.cookie,
    r = writer.cookie;
  assert.ok(a && r);
  assert.equal((await write(r, { op: "settings", tag: "x" })).status, 403);
  const item = {
    op: "save",
    channel: 1,
    title: "Agenda",
    body:
      "Berita uji penerbitan dua tahap dan cadangan.".repeat(15) + "kataunik",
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
  const page = (
    await execute({ method: "GET", path: "/", article: 0, query: "KATAUNIK" })
  ).db;
  assert.ok(page.stories.find((x) => x.id === id).matched);
  assert.ok(!page.stories.find((x) => x.id === id).body.includes("kataunik"));
  const edited = (await read(a, id)).stories.find((x) => x.id === id);
  assert.equal(edited.live.title, "Agenda");
  assert.equal(edited.live.time, publicStory.time);
  assert.equal(edited.status, "Draf");
  assert.equal(
    (
      await write(a, {
        op: "comment",
        id,
        body: "Komentar uji",
        name: "Ana",
        website: "iklan",
      })
    ).status,
    422,
  );
  const comment = { op: "comment", id, body: "Komentar uji", name: "Ana" };
  assert.ok((await write(a, comment)).message);
  assert.equal((await write(a, comment)).status, 429);
  assert.equal(
    (await write("", { op: "comment", id, body: "Halo", name: "Ana" })).status,
    403,
  );
  const settings = {
    op: "settings",
    tag: "MediaIntelektual",
    online: "on",
    contact: "desk@example.test",
  };
  assert.ok((await write(a, settings)).message);
  const { default: handler } = await import("../netlify/functions/portal.mjs");
  const visit = (path, init) =>
    handler(new Request("https://test.local" + path, init), { ip: "test" });
  const full = await visit("/berita/" + id + "/agenda/");
  assert.equal(full.status, 200);
  const markup = await full.text();
  assert.ok(markup.includes('"@type":"NewsArticle"'));
  assert.ok(markup.includes("kataunik"));
  assert.ok(!markup.includes('"title":"Revisi"'));
  assert.ok(
    !markup.includes(administrator.key) &&
      !markup.includes(administrator.recovery),
  );
  const sitemap = await (await visit("/sitemap.xml")).text();
  assert.ok(
    sitemap.includes("/penulis/2") &&
      sitemap.includes("/berita/" + id + "/agenda/"),
  );
  assert.equal((await visit("/penulis/2")).status, 200);
  assert.equal((await visit("/penulis/999999")).status, 404);
  const found = await (await visit("/?q=kataunik")).text();
  assert.ok(found.includes('"matched":true'));
  assert.equal(
    (await visit("/api", { method: "POST", body: "{}" })).status,
    403,
  );
  const headers = {
    origin: "https://test.local",
    "content-type": "application/json",
    "x-mi-form": "1",
  };
  const api = (data) =>
    visit("/api", { method: "POST", headers, body: JSON.stringify(data) });
  assert.equal((await api({ op: "save", action: "Terbit" })).status, 401);
  assert.equal(
    (await api({ op: "comment", id, body: ["Invalid"] })).status,
    400,
  );
  const report = {
    op: "report",
    name: "Nara",
    title: "Kegiatan warga",
    body: "Laporan uji kegiatan warga setempat",
    location: "Makassar",
  };
  assert.equal((await api(report)).status, 200);
  assert.equal((await api(report)).status, 429);
  for (let i = 0; i < 4; i++)
    assert.equal((await api({ ...report, body: report.body + i })).status, 200);
  assert.equal((await api({ ...report, body: report.body + "!" })).status, 429);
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
  assert.equal((await read(a, 0, "/ruang/akun")).devices.length, 1);
  assert.equal(
    (await write(a, { op: "revoke", device: "others" })).status,
    undefined,
  );
  assert.equal((await read(r)).uid, 2);
  const reset = {
    op: "reset",
    role: "redaksi",
    login: "redaksi",
    password: randomBytes(24).toString("hex"),
    recovery: writer.recovery,
  };
  assert.equal((await write("", reset)).status, 401);
  // Simulate the next valid authenticator window in the isolated fixture.
  const nextWindow = () =>
    php(
      `$pdo=new PDO('sqlite:'.stream_get_contents(STDIN)); $pdo->exec("UPDATE items SET payload=json_set(payload,'$.lastOtp',0) WHERE kind='staff' AND id=2");`,
      sqlite,
    );
  nextWindow();
  const again = await write("", {
    op: "login",
    login: "redaksi",
    role: "redaksi",
    password: writer.pass,
    code: otp(writer.key),
  });
  const devices = (await read(r, 0, "/ruang/akun")).devices;
  assert.equal(devices.length, 2);
  const other = devices.find((d) => !d.current);
  assert.equal(
    (await write(a, { op: "revoke", device: other.id })).status,
    404,
  );
  assert.ok((await write(r, { op: "revoke", device: other.id })).message);
  assert.equal((await read(again.cookie)).uid, null);
  nextWindow();
  assert.ok((await write("", { ...reset, code: otp(writer.key) })).message);
  assert.equal((await read(r)).uid, null);
  assert.equal(
    (await write("", { ...reset, code: otp(writer.key) })).status,
    401,
  );
  fs.copyFileSync(home + copy, sqlite);
  assert.equal(
    (await read(a, id)).stories.find((s) => s.id === id).title,
    "Revisi",
  );
  const success = async (cookie, data) => {
    const res = await write(cookie, data);
    assert.ok(res.message, res.error || data.op);
    return res;
  };
  const stats = async (cookie, days, interval) =>
    (
      await execute({
        method: "GET",
        cookie,
        path: "/ruang/statistik",
        days,
        interval,
        article: 0,
      })
    ).db.analytics;
  const report7 = await stats(a, 7, "day");
  assert.equal(report7.timeline.length, 7);
  assert.ok(report7.readers >= 1);
  assert.ok(
    report7.articles.some((x) => x.title === "Agenda" && x.live && x.hits >= 1),
  );
  assert.ok(!(await stats(r, 30, "week")).articles.some((s) => s.author !== 2));
  assert.ok((await stats(a, 90, "month")).timeline.length >= 3);
  const publicTitle = async () =>
    (await read("", 0, "/")).stories.find((x) => x.id === id)?.title;
  const correction = {
    ...item,
    id,
    title: "Koreksi agenda",
    action: "Tinjauan",
  };
  await success(r, { ...correction, version: 3 });
  assert.equal(await publicTitle(), "Agenda");
  await success(a, {
    op: "batch",
    operation: "Revisi",
    action: "Revisi",
    selection: id + ":4",
    note: "Lengkapi sumber",
  });
  await success(r, { ...correction, version: 5 });
  await success(a, {
    op: "status",
    id,
    version: 6,
    action: "Ditolak",
    note: "Cek data",
  });
  assert.equal(await publicTitle(), "Agenda");
  await success(r, { ...correction, version: 7 });
  await success(a, { ...correction, version: 8, action: "Terbit" });
  assert.equal(await publicTitle(), correction.title);
  const notices = (await read(r)).alerts;
  for (const text of ["Disetujui", "Ditolak", "Perlu revisi"])
    assert.ok(notices.some((n) => n.text.includes(text)));
  await success(r, { op: "readAlerts" });
  assert.ok((await read(r)).alerts.every((n) => n.read));
  await success(a, {
    ...settings,
    company: "Penerbit",
    telephone: "0800",
    address: "Makassar",
    about: "Uji profil",
  });
  assert.equal((await read("", 0, "/tentang")).config.company, "Penerbit");
  const image =
    "data:image/jpeg;base64," +
    fs.readFileSync("release/assets/city.jpg").toString("base64");
  await success(r, { op: "media", image, title: "Media uji" });
  const asset = (await read(a)).library[0];
  assert.equal(
    (await write(r, { op: "asset", action: "remove", id: asset.id })).status,
    403,
  );
  await success(a, {
    op: "asset",
    action: "edit",
    id: asset.id,
    title: "Foto baru",
    credit: "Tim",
  });
  assert.equal((await read(a)).library[0].title, "Foto baru");
  await success(a, { op: "asset", action: "remove", id: asset.id });
  assert.ok(!(await read(a)).library.some((m) => m.id === asset.id));
  const assignment = (await read(a)).reports[0];
  await success(a, {
    op: "assign",
    status: "Ditugaskan",
    id: assignment.id,
    assignee: 2,
    deadline: when,
  });
  assert.ok((await read(r)).reports[0].due > Date.now());
  await success(a, {
    op: "flash",
    breaking: id,
    label: "Terkini",
    start: when,
  });
  assert.ok(!(await read("", 0, "/")).config.breaking);
  await success(a, { op: "flash", breaking: id, label: "Terkini" });
  assert.equal((await read("", 0, "/")).config.breaking, id);
  await success(a, { op: "ads", article: "123456", "pos-article": "before" });
  const config = (await read(a)).config;
  assert.equal(config.positions.article, "before");
  assert.equal(config.ads.article, "");
  assert.equal(config.units.article, "123456");
  assert.equal(
    (await write(r, { op: "snapshot", action: "create" })).status,
    403,
  );
  await success(a, { op: "snapshot", action: "create" });
  const manual = (await read(a, 0, "/ruang/cadangan")).backups.find((x) =>
    x.startsWith("backup-manual-"),
  );
  assert.ok(manual);
  await success(a, { op: "permissions", id: 2, name: "Redaksi Baru" });
  assert.equal((await read(r)).uid, null);
  await success(a, {
    ...item,
    id,
    version: 9,
    action: "Terbit",
    title: "Sesudah cadangan",
  });
  const restore = {
    op: "snapshot",
    action: "restore",
    copy: manual,
    current: administrator.pass,
  };
  assert.equal((await write(a, restore)).status, 422);
  assert.equal(await publicTitle(), "Sesudah cadangan");
  await success(a, { ...restore, confirm: "PULIHKAN" });
  assert.equal(await publicTitle(), correction.title);
  assert.ok(fs.readdirSync(home).some((k) => k.startsWith("backup-safety-")));
  const restoredAssignment = php(
    `$pdo=new PDO('sqlite:'.stream_get_contents(STDIN)); echo $pdo->query("SELECT count(*) FROM items WHERE kind='reports' AND json_extract(payload,'$.assignee')=2")->fetchColumn();`,
    sqlite,
  );
  assert.equal(restoredAssignment, "0");
  assert.equal((await read(a)).uid, null);
  console.log(
    "OK: analytics, live corrections, review, alerts, assignments, ads, breaking news, permissions, restore",
  );
  console.log(
    "OK: access, enrollment, password rotation, device revocation, OTP, recovery, spam, full search, drafts, live, schedules, backup",
  );
} finally {
  for (const name of fs.readdirSync(home)) fs.unlinkSync(home + name);
  fs.rmdirSync(home);
}
