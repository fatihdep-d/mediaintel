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
for (const file of ["edition.css", "enhancements.css"])
  cpSync("demo/" + file, "dist/" + file);
write(
  "dist/demo.js",
  [
    "reader.js",
    "newsroom.js",
    "operations.js",
    "workspace.js",
    "layout.js",
    "discovery.js",
    "demo.js",
  ]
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
import { build } from "esbuild";
const options = {
  outdir: "dist/assets",
  bundle: true,
  minify: true,
  platform: "browser",
  target: "es2020",
  legalComments: "inline",
};
await build({ ...options, entryPoints: ["demo/markup.js"], format: "iife" });
await build({
  ...options,
  entryPoints: ["demo/writing.js", "demo/reports.js"],
  format: "esm",
});
for (const file of ["pdfmake.min.js", "vfs_fonts.js"])
  cpSync("node_modules/pdfmake/build/" + file, "dist/assets/" + file);
