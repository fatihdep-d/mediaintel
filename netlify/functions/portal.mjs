import { execute, storage } from "../../server/store.mjs";
import {randomBytes} from "node:crypto";
import { readFileSync } from "node:fs";
export const config = {
  path: "/*", preferStatic: true,
  rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
const sections = {
  "/tentang": "Tentang kami", "/kontak": "Kontak",
  "/tim-redaksi": "Tim redaksi", "/privasi": "Kebijakan privasi",
  "/koreksi": "Hak jawab dan koreksi", "/terpopuler": "Berita terpopuler",
};
function deviceLabel(ua) {
  const browser = /Edg/i.test(ua) ? "Edge" : /Firefox|FxiOS/i.test(ua) ? "Firefox" :
    /Chrome|CriOS/i.test(ua) ? "Chrome" : /Safari/i.test(ua) ? "Safari" : "Browser";
  const os = /Android/i.test(ua) ? "Android" : /iPhone|iPad/i.test(ua) ? "iOS" :
    /Windows/i.test(ua) ? "Windows" : /Macintosh/i.test(ua) ? "macOS" : /Linux/i.test(ua) ? "Linux" : "lain";
  return browser + " · " + os;
}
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
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "Cross-Origin-Resource-Policy": "same-origin",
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
  const writer = /^\/penulis\/\d+$/.test(p) && db.users.find(u=>u.id === Number(p.split("/")[2]) && db.stories.some(s=>s.author===u.id));
  const section = sections[p];
  const missing =
    (!["/", "/lapor", "/admin", "/redaksi"].includes(p) &&
      !privatePage && !section && !writer &&
      !post) ||
    (params.has("kanal") &&
      params.get("kanal") &&
      !db.channels[Number(params.get("kanal")) - 1]);
  const index =
    c.online &&
    !privatePage &&
    !missing &&
    !["simpan", "q", "riwayat", "tanggal", "periode", "page"].some((k) => params.has(k));
  const title =
    post?.title || writer?.name || section || (params.has("indeks") && !params.get("kanal") && "Indeks berita") ||
    db.channels[Number(params.get("kanal")) - 1] ||
    (missing
      ? "Halaman tidak ditemukan"
      : privatePage
        ? "Ruang redaksi"
        : p === "/lapor"
          ? "Lapor kejadian"
          : "Berita Makassar dan Sulawesi Selatan");
  const description = (post?.seo || post?.summary || post?.body || writer?.bio || (section && section+" · MediaIntelektual, Makassar dan Sulawesi Selatan") || c.tag).slice(
    0,
    160,
  );
  const canonical =
    origin +
    (post
      ? articleUrl(post)
      : p === "/" && params.get("kanal")
        ? "/?kanal=" + Number(params.get("kanal"))
        : p === "/" && params.has("indeks") ? "/?indeks=1" : p);
  const image = origin + (post?.image || writer?.avatar || c.logo || "/assets/mi.svg");
  const profile = db.users.find((a) => a.id === post?.author);
  const publisher = {"@type":"NewsMediaOrganization",name:"MediaIntelektual",url:origin + "/",logo:origin+(c.logo||"/assets/mi.svg"),sameAs:Object.values(c.social || {}).filter(Boolean)};
  const schema = post ? {
    "@type":"NewsArticle", headline:title, description, image:[image], publisher,
    datePublished:new Date(post.time).toISOString(),
    dateModified:new Date(Math.max(post.time,post.updated || 0)).toISOString(),
    author:{"@type":"Person",name:profile?.name,url:origin+"/penulis/"+post.author},
    mainEntityOfPage:canonical,articleSection:db.channels[post.channel-1],
  } : writer ? {"@type":"ProfilePage",mainEntity:{"@type":"Person",name:writer.name,url:canonical,description:writer.bio}}
    : {"@type":p==="/" && !params.size?"WebSite":"CollectionPage",name:title,url:canonical,publisher};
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
 <meta property="og:locale" content="id_ID">
 <meta name="twitter:title" content="${esc(title)}">
 <meta name="twitter:description" content="${esc(description)}">
 <meta name="twitter:image" content="${esc(image)}">
 ${!privatePage && !missing ? '<script type="application/ld+json">'+json({"@context":"https://schema.org",inLanguage:"id-ID",...schema})+'</script>' : ""}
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
    if (request.url.length > 4096 || (searchParams.get("q") || "").length > 180)
      return output("Kueri terlalu panjang", "text/plain", 400);
    const visitorName=local?"mi_reader":"__Host-mi-reader";
    const known=(request.headers.get("cookie")||"").split(/;\s*/).find(c=>c.startsWith(visitorName+'='))?.slice(visitorName.length+1);
    const visitor=/^[a-f0-9]{32}$/.test(known)?known:randomBytes(16).toString("hex");
    const args = {
      visitor,days:searchParams.get('hari'),interval:searchParams.get('grup'),
      device: deviceLabel(request.headers.get("user-agent") || ""),
      query: searchParams.get("q") || "",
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
        !/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") || "")
      )
        return output("Akses ditolak", "text/plain", 403);
      if (Number(request.headers.get("content-length")) > 3800000)
        return output("Terlalu besar", "text/plain", 413);
      const text = await request.text();
      if (Buffer.byteLength(text) > 3800000)
        return output("Terlalu besar", "text/plain", 413);
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        return output("JSON tidak valid", "text/plain", 400);
      }
      if (!data || typeof data !== "object" || Array.isArray(data))
        return output("Formulir tidak valid", "text/plain", 400);
      if (Object.keys(data).length > 48 || Object.entries(data).some(([key,value])=>
        key === "gallery" ? !Array.isArray(value) || value.length > 4 || value.some(v=>typeof v!=="string" || v.length>64) :
        !["string","number","boolean"].includes(typeof value)))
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
    if (!["/", "/admin", "/redaksi", "/lapor", "/robots.txt", "/sitemap.xml", "/ads.txt"].includes(p) &&
        !sections[p] && !article && !/^\/penulis\/\d+$/.test(p) && !/^\/ruang(?:\/[a-z]+(?:\/\d+)?)?$/.test(p))
      return output("Halaman tidak ditemukan", "text/plain", 404);
    const { db } = await execute(args);
    if (db.mustSecure && p !== "/ruang/akun")
      return output("", "text/plain", 303, {Location:"/ruang/akun/"});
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
          `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${online ? ["/", "/?indeks=1", ...Object.keys(sections), ...db.channels.map((_,i)=>"/?kanal="+(i+1)), ...new Set(db.stories.map(s=>"/penulis/"+s.author)), ...db.stories.map(articleUrl)].map((href) => "<url><loc>" + esc(origin + href) + "</loc></url>").join("") : ""}</urlset>`,
        "application/xml",
      );
    if (p === "/ads.txt")
      return output(
        online && publisher
          ? "google.com, " + publisher.slice(3) + ", DIRECT, f08c47fec0942fa0\n"
          : "# Belum ada penjual iklan aktif.\n",
      );
    const response=page(db, origin, p, article, searchParams);
    if(db.track && known!==visitor && response.ok)response.headers.set("Set-Cookie",visitorName+"="+visitor+"; Path=/; HttpOnly; SameSite=Lax; Max-Age=7776000"+(local?"":"; Secure"));
    return response;
  } catch (error) {
    console.error(
      "Portal request failed",
      error.name,
      error.code || error.status || "",
      // Keep private request data out of logs.
    );
    return output(
      "Layanan sementara tidak tersedia. Silakan coba lagi.",
      "text/plain",
      503,
      { "Retry-After": "10" },
    );
  }
}
