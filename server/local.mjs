import http from "node:http";
import fs from "node:fs";
process.env.MI_LOCAL = "1";
const { default: handler } = await import("../netlify/functions/portal.mjs");
http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://" + req.headers.host);
    const file = "release" + url.pathname;
    if (
      /^\/(assets\/)?[\w.-]+\.(css|js|svg|webp|jpg|woff2)$/.test(
        url.pathname,
      ) &&
      fs.existsSync(file)
    ) {
      res.setHeader(
        "Content-Type",
        {
          js: "application/javascript",
          css: "text/css",
          svg: "image/svg+xml",
          jpeg: "image/jpeg",
          jpg: "image/jpeg",
          woff2: "font/woff2",
          webp: "image/webp",
        }[file.split(".").pop()],
      );
      res.end(fs.readFileSync(file));
      return;
    }
    const chunks = [];
    for await (const b of req) chunks.push(b);
    const response = await handler(
      new Request(url, {
        method: req.method,
        headers: req.headers,
        body: chunks.length ? Buffer.concat(chunks) : undefined,
      }),
      { ip: "127.0.0.1" },
    );
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  })
  .listen(Number(process.env.PORT || 8253), "127.0.0.1", () =>
    console.log("http://127.0.0.1:" + (process.env.PORT || 8253)),
  );
