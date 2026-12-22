import "../demo/build.mjs";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
const mkdir = (dir) => fs.mkdirSync(dir, { recursive: true });
for (const dir of ["release", "runtime-files", ".runtime"]) mkdir(dir);
const archive = ".runtime/php.tar.gz";
if (!fs.existsSync(archive))
  execFileSync("curl", [
    "-fsSL",
    "--retry",
    "3",
    "https://dl.static-php.dev/static-php-cli/bulk/php-8.4.23-cli-linux-x86_64.tar.gz",
    "-o",
    archive,
  ]);
if (
  createHash("sha256").update(fs.readFileSync(archive)).digest("hex") !==
  "5fa2b5f1cc9d7f79b19718926b4f4f0bb6949db52073b2fabf8ae52de3993af5"
)
  throw Error("Unexpected PHP archive");
execFileSync("tar", ["-xzf", archive, "-C", ".runtime", "php"]);
fs.writeFileSync(
  "runtime-files/php.gz",
  gzipSync(fs.readFileSync(".runtime/php"), { level: 1 }),
);
for (const path of [
  "assets",
  "licenses",
  "edition.css",
  "enhancements.css",
  "seed.js",
  "demo.js",
])
  fs.cpSync("dist/" + path, "release/" + path, { recursive: true });
fs.copyFileSync("demo/index.html", "runtime-files/head.html");
fs.writeFileSync(
  "runtime-files/photo.json",
  fs.readFileSync("demo/photos.json"),
);
fs.rmSync("release/_redirects", { force: true });
fs.writeFileSync(
  "release/_headers",
  "/assets/*\n  X-Content-Type-Options: nosniff\n  Cache-Control: public, max-age=3600, must-revalidate\n",
);
if (process.env.MI_INITIALIZE === "1" && fs.existsSync(".runtime/first.json"))
  fs.copyFileSync(".runtime/first.json", "runtime-files/first.json");
else fs.rmSync("runtime-files/first.json", { force: true });
const data = JSON.parse(
  fs.readFileSync("dist/seed.js", "utf8").replace("const seed=", ""),
);
const samples = [...data.articles.slice(0, 11), ...data.extra].map(
  ([channel, image, title, ...body], i) => ({
    id: i < 11 ? i + 1 : 101 + i - 11,
    channel,
    image: "/assets/" + image + ".jpg",
    title,
    body: body.join("\n\n"),
    author: 0,
    editor: 0,
    views: 0,
    status: "Terbit",
    time: Date.UTC(2026, 0, 1, 10) - 3600000 * i,
    sample: true,
    gallery: i === 0 ? ["wave", "sea"] : [],
  }),
);
fs.writeFileSync("runtime-files/samples.json", JSON.stringify(samples));
fs.writeFileSync(
  "release/seed.js",
  "const seed=" + JSON.stringify({ ...data, articles: [], extra: [] }),
);
execFileSync("php", [
  ...(process.platform === "win32" && !execFileSync("php", ["-m"], { encoding: "utf8" }).split(/\r?\n/).includes("gd") ? ["-d","extension=gd"] : []),
  "-r",
  `foreach(glob("release/assets/*.jpg") as $src){
      foreach (['webp'=>0,'thumb.webp'=>480] as $suffix=>$width) {
        $dest=substr($src,0,-3).$suffix;
        if (is_file($dest) && filemtime($dest)>=filemtime($src)) continue;
        $im=imagecreatefromjpeg($src);
        if ($width && imagesx($im)>$width) $im=imagescale($im,$width);
        if(!imagewebp($im,$dest,$width?76:82))exit(1);
        unset($im);
      }
    }`,
]);
