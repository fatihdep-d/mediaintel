import MarkdownIt from "markdown-it";
const md = new MarkdownIt("commonmark", { html: false, breaks: true });
md.validateLink = (url) =>
  /^https:\/\/[^\s]+$/i.test(url) ||
  /^\/(?:media\/[a-f0-9]{48}|assets\/[a-z0-9_-]+)\.jpg$/.test(url);
md.renderer.rules.image = (tokens, i) => {
  const src = tokens[i].attrGet("src");
  const alt = md.utils.escapeHtml(tokens[i].content);
  return src.startsWith("/") && md.validateLink(src)
    ? `<img loading="lazy" src="${src}" alt="${alt}">`
    : alt;
};
md.renderer.rules.link_open = (tokens, i, opts, env, self) => {
  tokens[i].attrSet("rel", "noopener noreferrer");
  tokens[i].attrSet("target", "_blank");
  return self.renderToken(tokens, i, opts);
};
globalThis.miMarkup = {
  inline: (t) => md.renderInline(t),
  block: (t) => md.render(t),
};
