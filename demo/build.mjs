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
  "demo.js",
  "_headers",
  "_redirects",
])
  cpSync("demo/" + file, "dist/" + file);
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
write(
  "dist/seed.js",
  "const seed=" +
    JSON.stringify({ extra, channels, articles, views, icons, footerLinks }),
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
