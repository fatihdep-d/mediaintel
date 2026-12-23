import "../demo/build.mjs";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
fs.mkdirSync("release", { recursive: true });
for (const name of [
  "assets",
  "licenses",
  "edition.css",
  "enhancements.css",
  "seed.js",
  "portal.js",
])
  fs.cpSync("dist/" + name, "release/" + name, { recursive: true });
for (const [src, dst] of [
  ["demo/index.html", "head.html"],
  ["demo/photos.json", "photos.json"],
])
  fs.copyFileSync(src, "backend/resources/portal/" + dst);
execFileSync("php", [
  ...(process.platform === "win32" &&
  !execFileSync("php", ["-m"], { encoding: "utf8" })
    .split(/\r?\n/)
    .includes("gd")
    ? ["-d", "extension=gd"]
    : []),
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
for (const name of [
  "assets",
  "licenses",
  "edition.css",
  "enhancements.css",
  "seed.js",
  "portal.js",
])
  fs.cpSync("release/" + name, "backend/public/" + name, { recursive: true });
