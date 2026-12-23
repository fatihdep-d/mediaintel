import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { runInNewContext } from "node:vm";
const files = readdirSync("release/assets");
const seed = JSON.parse(
  readFileSync("release/seed.js", "utf8").replace("const seed=", ""),
);
const { createReader } = runInNewContext(
  readFileSync("demo/reader.js", "utf8") + ";({createReader})",
  { localStorage: { getItem: () => "yes" } },
);
test("public assets and server shell", () => {
  assert.ok(!readdirSync("release").includes("index.html"));
  assert.ok(
    readFileSync("backend/resources/portal/head.html", "utf8").includes(
      "/portal.js",
    ),
  );
  assert.ok(!seed.articles && !seed.extra && !seed.views);
  assert.doesNotMatch(seed.footerLinks, /\.example|\(demo\)|netlify/i);
  for (const name of Object.keys(seed.photos)) {
    assert.ok(files.includes(name + ".jpg"));
    assert.ok(files.includes(name + ".webp"));
    assert.ok(files.includes(name + ".thumb.webp"));
  }
});
test("calendar shows original publication and a separately scheduled revision", () => {
  const { createDesk } = runInNewContext(
    readFileSync("demo/newsroom.js", "utf8") + ";({createDesk})",
    {},
  );
  const now = Date.UTC(2026, 2, 12, 6);
  const live = { id: 1001, title: "Versi tayang", time: now, status: "Terbit" };
  const draft = { id: 1001, live, status: "Draf", title: "Revisi", time: null };
  const desk = createDesk({
    own: [draft],
    now,
    icon: String,
    esc: String,
    badgeState: String,
    date: String,
    q: new URLSearchParams(),
    map: (list, fn) => list.map(fn).join(""),
  });
  assert.match(desk.calendar(), /Versi tayang/);
  assert.doesNotMatch(desk.calendar(), /Revisi/);
  draft.status = "Terjadwal";
  draft.time = now + 86400000;
  assert.match(desk.calendar(), /Versi tayang.*Revisi/);
});
test("topics follow the edition and related results favor shared keywords", () => {
  const { discovery } = runInNewContext(
    readFileSync("demo/discovery.js", "utf8") + ";({discovery})",
    {},
  );
  const published = [
    "Festival literasi",
    "Berita olahraga",
    "Festival literasi sekolah",
  ].map((title, id) => ({ id, title, channel: 1, time: id }));
  const feed = discovery({
    db: { channels: ["Daerah"], users: [] },
    published,
    cfg: {},
    q: new URLSearchParams(),
  });
  assert.ok(feed.topics.includes("Festival"));
  assert.equal(feed.related(published[0])[0].id, 2);
});
test("only configured ad placements appear after launch", () => {
  for (const name of ["home-banner", "sidebar", "article"]) {
    const cfg = {
      online: false,
      publisher: "ca-pub-0000000000000000",
      ads: {},
    };
    const reader = createReader({ cfg, esc: String });
    assert.equal(reader.slot(name), "");
    cfg.online = true;
    assert.equal(reader.slot(name), "");
    cfg.ads[name] = "1234567890";
    assert.match(reader.slot(name), /data-ad-slot="1234567890"/);
    cfg.positions = { [name]: "before" };
    assert.equal(reader.slot(name), "");
    assert.match(reader.slot(name, "before"), /data-ad-slot="1234567890"/);
  }
});
test("editor formatting survives public rendering without raw HTML or external images", () => {
  for (const file of [
    "writing.js",
    "desk.css",
    "reports.js",
    "pdfmake.min.js",
    "vfs_fonts.js",
  ])
    assert.ok(files.includes(file));
  const { block } = runInNewContext(
    readFileSync("release/assets/markup.js", "utf8") + ";miMarkup",
    {},
  );
  assert.match(block("## Berita"), /<h2>Berita<\/h2>/);
  assert.match(block("* **Judul**"), /<li><strong>Judul<\/strong><\/li>/);
  assert.match(block("![Foto](/assets/city.jpg)"), /<img /);
  assert.doesNotMatch(
    block("<b>Judul</b> ![Foto](https://example.test/image.jpg)"),
    /<b>|<img /,
  );
});

test("responsive layout keeps the role menu, editor and sign-out reachable", () => {
  const { createLayout } = runInNewContext(
    readFileSync("demo/layout.js", "utf8") + ";({createLayout})",
    {},
  );
  const html = readFileSync("backend/resources/portal/head.html", "utf8");
  assert.match(html, /\/assets\/layout\.css/);
  assert.ok(files.includes("layout.css"));
  for (const admin of [false, true]) {
    const layout = createLayout({
      admin,
      icon: (name) => {
        assert.ok(seed.icons[name], name);
        return seed.icons[name];
      },
      map: (rows, fn) => rows.map(fn).join(""),
      logo: "",
      button: (label) => label,
      form: (op, inner) => op + inner,
      sheet: (id, title, body) => body,
    });
    const side = layout.side("berita");
    assert.equal((side.match(/aria-current="page"/g) || []).length, 1);
    assert.equal(side.includes('/ruang/tim"'), admin);
    assert.equal(side.includes('/ruang/cadangan"'), admin);
    const editor = layout.mobile("tulis");
    const dock = editor.slice(editor.indexOf('class="deskDock"'));
    assert.match(editor, /Keluar/);
    assert.match(dock, /href="\/ruang\/tulis" class="on"/);
    assert.match(dock, /data-panel="deskMenu"/);
    assert.ok(dock.includes(admin ? '/ruang/tinjauan"' : '/ruang/laporan"'));
    assert.equal(dock.includes('/ruang/tinjauan"'), admin);
  }
});
