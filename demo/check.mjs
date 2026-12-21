// Run after node demo/build.mjs. These checks use only Node and the generated files.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { runInNewContext } from "node:vm";
const dist = (path) =>
  readFileSync(new URL("../dist/" + path, import.meta.url), "utf8");
const seed = runInNewContext(dist("seed.js") + ";seed");
const { createReader } = runInNewContext(
  readFileSync(new URL("reader.js", import.meta.url), "utf8") +
    ";({createReader})",
);
const reader = createReader({ seed });
test("only bundled public stories get independent share pages", () => {
  const articles = [...seed.articles.slice(0, 11), ...seed.extra];
  for (const [i, [channel, pic, title, ...paragraphs]] of articles.entries()) {
    const id = i < 11 ? i + 1 : i + 90;
    const story = {
      id,
      channel,
      title,
      image: "/assets/" + pic + ".jpg",
      body: paragraphs.join("\n\n"),
    };
    assert(reader.shareable(story));
    assert(!reader.shareable({ ...story, local: true }));
    assert(!reader.shareable({ ...story, title: "Diubah" }));
    const html = dist("berita/" + id + "/index.html");
    assert(html.includes('property="og:title"'));
    assert(html.includes(story.image));
    assert(html.includes("noindex"));
  }
  assert(!reader.shareable({ id: 12 }));
  assert(!reader.shareable({ id: 113 }));
  assert(!reader.shareable({ id: 14 }));
});
test("ad placeholders are inert and restricted to the demo origin", () => {
  for (const name of ["home-banner", "sidebar", "article"]) {
    const slot = reader.slot(name);
    assert(slot.includes('data-ad-slot="' + name + '"'));
    assert(!/script|href=|iframe/i.test(slot));
  }
  assert(dist("_headers").includes("connect-src 'none'"));
});
test("the demo calendar and all illustrations are built", () => {
  assert(dist("ruang/kalender/index.html").includes("/demo.js"));
  const photos = readdirSync(new URL("../dist/assets/", import.meta.url));
  for (const name of Object.keys(seed.photos))
    assert(photos.includes(name + ".jpg"));
});
