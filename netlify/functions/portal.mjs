import { execute, storage } from "../../server/store.mjs";
import { readFileSync } from "node:fs";
export const config = { path: "/*", preferStatic: true };
const html = readFileSync("runtime-files/head.html", "utf8");
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const json = (v) => JSON.stringify(v).replaceAll("<", "\\u003c");
const articleUrl = (s) =>
  "/berita/" + s.id + "/" + (s.slug ? s.slug + "/" : "");
const base = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Frame-Options": "DENY",
};
function output(data, type = "text/plain", status = 200, extra = {}) {
  return new Response(data, {
    status,
    headers: { ...base, "Content-Type": type + "; charset=utf-8", ...extra },
  });
}
function page(db, origin, p, id, params) {
  const c = db.config;
  const privatePage = /^\/(ruang|admin|redaksi)(\/|$)/.test(p);
  const post = db.stories.find((s) => s.id === id);
  const missing =
    (!["/", "/lapor", "/admin", "/redaksi"].includes(p) &&
      !privatePage &&
      !post) ||
    (params.has("kanal") &&
      params.get("kanal") &&
      !db.channels[Number(params.get("kanal")) - 1]);
  const index =
    c.online &&
    !privatePage &&
    !missing &&
    !["simpan", "q", "riwayat"].some((k) => params.has(k));
  const title =
    post?.title ||
    db.channels[Number(params.get("kanal")) - 1] ||
    (missing
      ? "Halaman tidak ditemukan"
      : privatePage
        ? "Ruang redaksi"
        : p === "/lapor"
          ? "Lapor kejadian"
          : "Berita Makassar dan Sulawesi Selatan");
  const description = (post?.seo || post?.summary || post?.body || c.tag).slice(
    0,
    160,
  );
  const canonical =
    origin +
    (post
      ? articleUrl(post)
      : p === "/" && params.get("kanal")
        ? "/?kanal=" + Number(params.get("kanal"))
        : p);
  const image = origin + (post?.image || c.logo || "/assets/mi-symbol.svg");
  const profile = db.users.find((a) => a.id === post?.author);
  const meta = `<title>${esc(title)} · MediaIntelektual</title>
 <meta name="description" content="${esc(description)}">
 <link rel="canonical" href="${esc(canonical)}">
 <meta property="og:type" content="${post ? "article" : "website"}">
 <meta property="og:site_name" content="MediaIntelektual">
 <meta property="og:title" content="${esc(title)}">
 <meta property="og:url" content="${esc(canonical)}">
 <meta property="og:image" content="${esc(image)}">
 <meta property="og:description" content="${esc(description)}">
 <meta name="twitter:card" content="summary_large_image">
 ${post ? `<script type="application/ld+json">${json({ "@context": "https://schema.org", "@type": "NewsArticle", headline: title, image: [image], datePublished: new Date(post.time).toISOString(), dateModified: new Date(Math.max(post.time, post.updated || 0)).toISOString(), author: [{ "@type": "Person", name: profile?.name }], mainEntityOfPage: canonical })}</script>` : ""}
 <script type="application/json" id="edition">${json(db)}</script>`;
  const fallback = privatePage
    ? "Ruang redaksi"
    : post
      ? "<article><h1>" +
        esc(title) +
        "</h1><p>" +
        esc(post.body) +
        "</p></article>"
      : db.stories
          .slice(0, 35)
          .map(
            (s) =>
              '<p><a href="' +
              esc(articleUrl(s)) +
              '">' +
              esc(s.title) +
              "</a></p>",
          )
          .join("");
  const content = html
    .replace("noindex,nofollow", index ? "index,follow" : "noindex,nofollow")
    .replace("/assets/mi.svg?v=2", c.favicon || "/assets/mi.svg?v=2")
    .replace(
      /<noscript>.*?<\/noscript>/,
      () => "<noscript>" + fallback + "</noscript>",
    )
    .replace(/<title>.*?<\/title>/, () => meta);
  const google = c.online && !privatePage && (c.ga || c.publisher);
  const scripts = google
    ? " https://www.googletagmanager.com https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com"
    : "";
  const csp = `default-src 'self'; script-src 'self'${scripts}; img-src 'self' data: blob:${google ? " https:" : ""}; connect-src 'self'${scripts}${google ? " https://*.google-analytics.com https://*.analytics.google.com" : ""}; style-src 'self' 'unsafe-inline'; frame-src 'self'${scripts}; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`;
  return output(content, "text/html", missing ? 404 : 200, {
    "Content-Security-Policy": csp,
    "X-Robots-Tag": index ? "index, follow" : "noindex, nofollow",
  });
}
export default async function handler(request, context) {
  try {
    const { pathname, searchParams, origin } = new URL(request.url);
    const p = pathname.replace(/\/+$/, "") || "/";
    const local = process.env.MI_LOCAL === "1";
    const cookieName = local ? "mi_local" : "__Host-mi";
    const cookie = (request.headers.get("cookie") || "")
      .split(/;\s*/)
      .find((s) => s.startsWith(cookieName + "="))
      ?.slice(cookieName.length + 1);
    const article =
      p === "/berita"
        ? Number(searchParams.get("id")) || 0
        : Number(p.match(/^\/berita\/(\d+)(?:\/[a-z0-9-]+)?$/)?.[1] || 0);
    const args = {
      ip: context.ip || "local",
      cookie,
      path: p,
      method: request.method,
      article,
      id: Number(
        searchParams.get("id") || p.match(/^\/ruang\/tulis\/(\d+)$/)?.[1] || 0,
      ),
    };
    if (request.method === "POST") {
      if (
        p !== "/api" ||
        request.headers.get("origin") !== origin ||
        request.headers.get("x-mi-form") !== "1" ||
        !request.headers.get("content-type")?.startsWith("application/json")
      )
        return output("Akses ditolak", "text/plain", 403);
      const text = await request.text();
      if (text.length > 3800000)
        return output("Terlalu besar", "text/plain", 413);
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        return output("JSON tidak valid", "text/plain", 400);
      }
      if (!data || typeof data !== "object" || Array.isArray(data))
        return output("Formulir tidak valid", "text/plain", 400);
      const {
        cookie: token,
        status,
        ...payload
      } = await execute({ ...args, data });
      const headers =
        token === undefined
          ? {}
          : {
              "Set-Cookie":
                cookieName +
                "=" +
                token +
                "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" +
                (token ? 28800 : 0) +
                (local ? "" : "; Secure"),
            };
      return output(json(payload), "application/json", status || 200, headers);
    }
    if (!["GET", "HEAD"].includes(request.method))
      return output("Metode tidak didukung", "text/plain", 405);
    if (/^\/media\/[a-f0-9]{48}\.jpg$/.test(p)) {
      if ((await execute({ ...args, method: "MEDIA" })).allowed) {
        const data = await storage().get(p.slice(7), { type: "arrayBuffer" });
        if (data)
          return new Response(data, {
            headers: { ...base, "Content-Type": "image/jpeg" },
          });
      }
      return output("Foto tidak ditemukan", "text/plain", 404);
    }
    if (p.startsWith("/assets/") || p.startsWith("/.netlify/"))
      return output("Tidak ditemukan", "text/plain", 404);
    const { db } = await execute(args);
    const { online, publisher } = db.config;
    if (p === "/robots.txt")
      return output(
        "User-agent: *\n" +
          (online
            ? "Disallow: /ruang\nDisallow: /admin\nDisallow: /redaksi\nSitemap: " +
              origin +
              "/sitemap.xml\n"
            : "Disallow: /\n"),
      );
    if (p === "/sitemap.xml")
      return output(
        "" +
          `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${online ? ["/", ...db.stories.map(articleUrl)].map((href) => "<url><loc>" + esc(origin + href) + "</loc></url>").join("") : ""}</urlset>`,
        "application/xml",
      );
    if (p === "/ads.txt")
      return output(
        online && publisher
          ? "google.com, " + publisher.slice(3) + ", DIRECT, f08c47fec0942fa0\n"
          : "# Belum ada penjual iklan aktif.\n",
      );
    return page(db, origin, p, article, searchParams);
  } catch (error) {
    console.error(
      "Portal request failed",
      error.name,
      error.code || error.status || "",
      error.stderr?.toString().slice(0, 160),
    );
    return output(
      "Layanan sementara tidak tersedia. Silakan coba lagi.",
      "text/plain",
      503,
      { "Retry-After": "10" },
    );
  }
}
