import {
  readFileSync as read,
  writeFileSync as write,
  cpSync,
  mkdirSync,
  readdirSync,
} from "node:fs";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
mkdirSync("dist", { recursive: true });
for (const dir of ["assets", "licenses"])
  cpSync("frontend/" + dir, "dist/" + dir, { recursive: true });
for (const file of [
  "edition.css",
  "index.html",
  "enhancements.css",
  "_headers",
  "_redirects",
])
  cpSync("demo/" + file, "dist/" + file);
write(
  "dist/demo.js",
  ["reader.js", "newsroom.js", "demo.js"]
    .map((name) => read("demo/" + name, "utf8"))
    .join("\n;\n"),
);
const icons = Object.fromEntries(
  readdirSync("frontend/icons")
    .filter((f) => f.endsWith(".svg"))
    .map((f) => [f.slice(0, -4), read("frontend/icons/" + f, "utf8")]),
);
// Read only the literal arrays in the demo seeder. No PHP or DB access.
const source = read("backend/database/seeders/DatabaseSeeder.php", "utf8");
function literal(pattern) {
  const value = source.match(pattern)?.[1];
  if (!value) throw Error("Check DatabaseSeeder layout");
  return JSON.parse(value.replaceAll("'", '"'));
}
// The demo renderer fills the logo, channel and year slots at runtime.
const footerLinks = read("frontend/views/footer-links.blade.php", "utf8");
const extra = JSON.parse(read("demo/edition.json", "utf8"));
const channels = literal(/\$channels=(\[.*?\]);/);
const articles = literal(/\$data=(\[[\s\S]*?\]);/);
const views = literal(/'views'=>(\[.*?\])/);
if (articles.length !== views.length) throw Error("Missing views");
const photos = JSON.parse(read("demo/photos.json", "utf8"));
for (const id of Object.keys(photos))
  if (!readdirSync("frontend/assets").includes(id + ".jpg"))
    throw Error("Foto tidak tersedia " + id);
write(
  "dist/seed.js",
  "const seed=" +
    JSON.stringify({
      photos,
      extra,
      channels,
      articles,
      views,
      icons,
      footerLinks,
    }),
);

cpSync("demo/index.html", "dist/404.html");
// Netlify Drop can omit rewrite rules. Serve each screen directly as well.
for (const route of [
  "admin",
  "redaksi",
  "lapor",
  "berita",
  "ruang",
  "ruang/tulis",
  "ruang/ringkasan",
  "ruang/berita",
  "ruang/kalender",
  "ruang/laporan",
  "ruang/tinjauan",
  "ruang/komentar",
  "ruang/kanal",
  "ruang/tim",
  "ruang/pengaturan",
]) {
  mkdirSync("dist/" + route, { recursive: true });
  cpSync("demo/index.html", "dist/" + route + "/index.html");
}

// Give social crawlers a static title and picture only for bundled public samples.
const base = new URL(
  process.env.URL || "https://mediaintelektual-demo.netlify.app",
).origin;
const html = read("demo/index.html", "utf8");
const escape = (v) =>
  v
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
function metadata(path, title, desc, photo, type) {
  const pageTitle = type === "article" ? title + " · MediaIntelektual" : title;
  const values = {
    "og:type": type,
    "og:locale": "id_ID",
    "og:site_name": "MediaIntelektual · Demo",
    "og:title": title,
    "og:description": desc,
    "og:image": base + "/assets/" + photo + ".jpg",
    "og:url": base + path,
  };
  return html.replace(
    /<title>.*?<\/title>/,
    () => `<title>${escape(pageTitle)}</title>
    <meta name="description" content="${escape(desc)}">
    <meta name="twitter:card" content="summary_large_image">
    ${Object.entries(values)
      .map(
        ([key, value]) => `<meta property="${key}" content="${escape(value)}">`,
      )
      .join("\n    ")}`,
  );
}
write(
  "dist/index.html",
  metadata(
    "/",
    "MediaIntelektual · Demo",
    "Simulasi portal berita Makassar dan Sulawesi Selatan.",
    "island",
    "website",
  ),
);
function preview([, image, title, first], id) {
  const path = `/berita/${id}/`;
  mkdirSync("dist" + path, { recursive: true });
  write(
    "dist" + path + "index.html",
    metadata(path, title, "Berita contoh · " + first, image, "article"),
  );
}
articles.slice(0, 11).forEach((a, i) => preview(a, i + 1));
extra.forEach((a, i) => preview(a, i + 101));
