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
  const otp = key => php(String.raw`require "backend/vendor/autoload.php"; echo (new PragmaRX\Google2FA\Google2FA)->getCurrentOtp(stream_get_contents(STDIN));`,key);
  const enroll = async role => {
    const pending = (await login(role)).cookie;
    const profile = await read(pending, 0, "/ruang/akun");
    assert.ok(profile.mustSecure && profile.setup);
    assert.equal((await write(pending,{op:"save",action:"Draf"})).status,403);
    const pass = randomBytes(22).toString("hex");
    const result = await write(pending,{op:"account",action:"enable",name:role,current:password,password:pass,code:otp(profile.setup)});
    assert.ok(result.cookie && result.recovery,result.error);
    assert.equal((await read(pending)).uid,null);
    assert.equal((await login(role)).status,401);
    return {...result,pass,key:profile.setup};
  };
  const administrator=await enroll("admin"), writer=await enroll("redaksi");
  const a = administrator.cookie, r = writer.cookie;
  assert.ok(a && r);
  assert.equal((await write(r, { op: "settings", tag: "x" })).status, 403);
  const item = {
    op: "save",
    channel: 1,
    title: "Agenda",
    body: "Berita uji penerbitan dua tahap dan cadangan.".repeat(15) + "kataunik",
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
  const page = (await execute({method:"GET",path:"/",article:0,query:"KATAUNIK"})).db;
  assert.ok(page.stories.find(x=>x.id===id).matched);
  assert.ok(!page.stories.find(x=>x.id===id).body.includes("kataunik"));
  const edited=(await read(a,id)).stories.find(x=>x.id===id);
  assert.equal(edited.live.title,"Agenda");
  assert.equal(edited.live.time,publicStory.time);
  assert.equal(edited.status,"Draf");
  assert.equal((await write(a,{op:"comment",id,body:"Komentar uji",name:"Ana",website:"iklan"})).status,422);
  const comment={op:"comment",id,body:"Komentar uji",name:"Ana"};
  assert.ok((await write(a,comment)).message);
  assert.equal((await write(a,comment)).status,429);
  assert.equal((await write("",{op:"comment",id,body:"Halo",name:"Ana"})).status,403);
  const settings = {op:"settings", tag:"MediaIntelektual", online:"on", contact:"desk@example.test"};
  assert.ok((await write(a,settings)).message);
  const { default: handler } = await import("../netlify/functions/portal.mjs");
  const visit = (path,init) => handler(new Request("https://test.local"+path,init),{ip:"test"});
  const full = await visit("/berita/"+id+"/agenda/");
  assert.equal(full.status,200);
  const markup = await full.text();
  assert.ok(markup.includes('"@type":"NewsArticle"'));
  assert.ok(markup.includes("kataunik"));
  assert.ok(!markup.includes('"title":"Revisi"'));
  assert.ok(!markup.includes(administrator.key) && !markup.includes(administrator.recovery));
  const sitemap = await (await visit("/sitemap.xml")).text();
  assert.ok(sitemap.includes("/penulis/2") && sitemap.includes("/berita/"+id+"/agenda/"));
  assert.equal((await visit("/penulis/2")).status,200);
  assert.equal((await visit("/penulis/999999")).status,404);
  const found = await (await visit("/?q=kataunik")).text();
  assert.ok(found.includes('"matched":true'));
  assert.equal((await visit("/api",{method:"POST",body:"{}"})).status,403);
  const headers = {origin:"https://test.local","content-type":"application/json","x-mi-form":"1"};
  const api = data=>visit("/api",{method:"POST",headers,body:JSON.stringify(data)});
  assert.equal((await api({op:"save",action:"Terbit"})).status,401);
  assert.equal((await api({op:"comment",id,body:["Invalid"]})).status,400);
  const report={op:"report",name:"Nara",title:"Kegiatan warga",body:"Laporan uji kegiatan warga setempat",location:"Makassar"};
  assert.equal((await api(report)).status,200);
  assert.equal((await api(report)).status,429);
  for (let i=0;i<4;i++) assert.equal((await api({...report,body:report.body+i})).status,200);
  assert.equal((await api({...report,body:report.body+"!"})).status,429);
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
  assert.equal((await read(a,0,"/ruang/akun")).devices.length,1);
  assert.equal((await write(a,{op:"revoke",device:"others"})).status,undefined);
  assert.equal((await read(r)).uid,2);
  const reset={op:"reset",role:"redaksi",login:"redaksi",password:randomBytes(24).toString("hex"),recovery:writer.recovery};
  assert.equal((await write("",reset)).status,401);
  // Simulate the next valid authenticator window in the isolated fixture.
  const nextWindow = () => php(`$pdo=new PDO('sqlite:'.stream_get_contents(STDIN)); $pdo->exec("UPDATE items SET payload=json_set(payload,'$.lastOtp',0) WHERE kind='staff' AND id=2");`,sqlite);
  nextWindow();
  const again = await write("",{op:"login",login:"redaksi",role:"redaksi",password:writer.pass,code:otp(writer.key)});
  const devices=(await read(r,0,"/ruang/akun")).devices;
  assert.equal(devices.length,2);
  const other=devices.find(d=>!d.current);
  assert.equal((await write(a,{op:"revoke",device:other.id})).status,404);
  assert.ok((await write(r,{op:"revoke",device:other.id})).message);
  assert.equal((await read(again.cookie)).uid,null);
  nextWindow();
  assert.ok((await write("",{...reset,code:otp(writer.key)})).message);
  assert.equal((await read(r)).uid,null);
  assert.equal((await write("",{...reset,code:otp(writer.key)})).status,401);
  fs.copyFileSync(home+copy,sqlite);
  assert.equal((await read(a,id)).stories.find(s=>s.id===id).title,"Revisi");
  console.log("OK: access, enrollment, password rotation, device revocation, OTP, recovery, spam, full search, drafts, live, schedules, backup");
} finally {
  for (const name of fs.readdirSync(home)) fs.unlinkSync(home + name);
  fs.rmdirSync(home);
}
