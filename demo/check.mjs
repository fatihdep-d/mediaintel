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
    readFileSync("runtime-files/head.html", "utf8").includes("/demo.js"),
  );
  assert.equal(seed.articles.length, 0);
  for (const name of Object.keys(seed.photos)) {
    assert.ok(files.includes(name + ".jpg"));
    assert.ok(files.includes(name + ".webp"));
  }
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
  }
});
