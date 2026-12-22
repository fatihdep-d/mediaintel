import { EditorState } from "prosemirror-state";
import { EditorView } from "prosemirror-view";
import {
  defaultMarkdownParser as parser,
  defaultMarkdownSerializer as serializer,
  schema,
} from "prosemirror-markdown";
import {
  baseKeymap,
  setBlockType,
  toggleMark,
  wrapIn,
  lift,
} from "prosemirror-commands";
import {
  wrapInList,
  splitListItem,
  liftListItem,
} from "prosemirror-schema-list";
import { keymap } from "prosemirror-keymap";
import { history, undo, redo } from "prosemirror-history";
import { diffWordsWithSpace } from "diff";

export function writing({ $, esc, toast, story }) {
  const form = $('form[data-op="save"]'),
    e = form.elements,
    body = e.body;
  const checks = $("#writingChecks");
  function progress() {
    const title = e.title.value.trim(),
      desc = (e.seo.value || e.summary.value).trim(),
      slug = e.slug.value.trim();
    const plain = body.value
      .replace(/!\[[^\]]*\]\([^)]+\)|[\s*#>_\-]+/gu, " ")
      .trim();
    const missing = [
      !/[\p{L}\p{N}]/u.test(title) && "judul",
      !e.channel.value && "kanal",
      plain.length < 30 && "isi minimal 30 karakter",
      body.value.length > 40000 && "maksimal 40.000 karakter",
    ].filter(Boolean);
    const tips = [
      !e.summary.value.trim() && "ringkasan",
      !e.source.value.trim() && "sumber",
      !e.caption.value.trim() && "keterangan foto",
      !e.credit.value.trim() && "kredit foto",
    ].filter(Boolean);
    const seo = [
      (title.length < 35 || title.length > 70) &&
        "Usahakan judul 35–70 karakter.",
      (desc.length < 100 || desc.length > 160) &&
        "Tulis deskripsi 100–160 karakter.",
      slug &&
        !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) &&
        "Gunakan slug singkat dengan tanda hubung.",
      plain.split(/\s+/).length < 150 &&
        "Periksa apakah topik sudah dibahas cukup mendalam.",
    ].filter(Boolean);
    const score = Math.max(
      0,
      Math.round(((7 - tips.length - missing.length) * 100) / 7),
    );
    checks.innerHTML = `<div><strong>Kelengkapan · ${score}%</strong><progress max="100" value="${score}" aria-label="Kelengkapan"></progress><span>${missing.length ? "Wajib dilengkapi · " + missing.join(", ") : "Syarat pengajuan terpenuhi"}</span>${tips.length ? "<small>Disarankan · " + tips.join(", ") + "</small>" : ""}</div>`;
    $("#seoScore").textContent = `${4 - seo.length}/4`;
    $("#seoHints").innerHTML =
      `<div><strong>Panduan SEO · ${4 - seo.length}/4</strong><progress max="4" value="${4 - seo.length}" aria-label="Saran SEO terpenuhi"></progress>${seo.map((v) => "<small>" + v + "</small>").join("") || "Semua saran terpenuhi."}</div>`;
  }
  progress();
  for (const name of ["change", "input", "draftrestored"])
    form.addEventListener(name, progress);
  document.querySelectorAll("[data-diff]").forEach(
    (b) =>
      (b.onclick = () => {
        const box = b.nextElementSibling,
          prev = story.versions[+b.dataset.diff].values;
        box.hidden = !box.hidden;
        b.textContent = box.hidden
          ? "Bandingkan dengan editor"
          : "Tutup perbandingan";
        if (box.hidden) return;
        const fields = {
          title: "Judul",
          headline: "Judul beranda",
          body: "Isi",
          summary: "Ringkasan",
          channel: "Kanal",
          slug: "Slug",
          seo: "SEO",
          source: "Sumber",
        };
        box.innerHTML =
          Object.entries(fields)
            .map(([k, label]) => {
              const before = String(prev[k] ?? ""),
                now = e[k].value;
              if (before === now) return "";
              const parts = diffWordsWithSpace(before, now, {
                timeout: 100,
                maxEditLength: 2000,
              }) || [
                { removed: true, value: before },
                { added: true, value: now },
              ];
              return (
                "<h4>" +
                label +
                "</h4>" +
                parts
                  .map((p) => {
                    const v = esc(p.value);
                    return p.added
                      ? "<ins>" + v + "</ins>"
                      : p.removed
                        ? "<del>" + v + "</del>"
                        : v;
                  })
                  .join("")
              );
            })
            .join("") || "Tidak ada perubahan teks.";
      }),
  );
  if (!e.cover) return;
  const toolbar = $(".formatTools");
  const holder = document.createElement("div");
  body.closest("label").after(holder);
  const { nodes, marks } = schema;
  const bold = toggleMark(marks.strong),
    italic = toggleMark(marks.em);
  const plugins = [
    history(),
    keymap({
      "Mod-b": bold,
      "Mod-i": italic,
      "Mod-z": undo,
      "Mod-y": redo,
      "Mod-Shift-z": redo,
      Enter: splitListItem(nodes.list_item),
    }),
    keymap(baseKeymap),
  ];
  function state() {
    const doc = parser.parse(body.value);
    doc.descendants((node) => {
      if (
        node.type === nodes.image &&
        !/^\/(?:media\/[a-f0-9]{48}|assets\/[a-z0-9_-]+)\.jpg$/.test(
          node.attrs.src,
        )
      )
        throw Error("Gunakan foto pustaka.");
    });
    return EditorState.create({ doc, plugins });
  }
  const view = new EditorView(holder, {
    state: state(),
    attributes: {
      role: "textbox",
      "aria-label": "Isi berita visual",
      "aria-multiline": "true",
      lang: "id",
    },
    handlePaste(view, event) {
      const text = event.clipboardData?.getData("text/plain");
      if (text) view.dispatch(view.state.tr.insertText(text));
      return true;
    },
    handleDrop() {
      return true;
    },
    dispatchTransaction(tr) {
      const next = view.state.apply(tr);
      view.updateState(next);
      if (!tr.docChanged) return;
      body.value = serializer.serialize(next.doc);
      body.dispatchEvent(new Event("input", { bubbles: true }));
    },
  });
  function extra(label, fn) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.onclick = fn;
    toolbar.append(b);
    return b;
  }
  const run = (cmd) => {
    cmd(view.state, view.dispatch, view);
    view.focus();
  };
  const inside = (node) => {
    const p = view.state.selection.$from;
    for (let i = p.depth; i > 0; i--) if (p.node(i).type === node) return true;
    return false;
  };
  function link() {
    const { from, to, empty } = view.state.selection;
    const url = prompt("Alamat tautan HTTPS", "https://");
    if (!url) return;
    if (!/^https:\/\/[^\s)]+$/.test(url))
      return toast("Masukkan alamat HTTPS.");
    const tr = view.state.tr;
    if (empty) tr.insertText(url);
    view.dispatch(
      tr.addMark(
        from,
        empty ? from + url.length : to,
        marks.link.create({ href: url }),
      ),
    );
    view.focus();
  }
  const actions = [
    () => run(bold),
    () => run(italic),
    () =>
      run(
        inside(nodes.heading)
          ? setBlockType(nodes.paragraph)
          : setBlockType(nodes.heading, { level: 2 }),
      ),
    () => run(inside(nodes.blockquote) ? lift : wrapIn(nodes.blockquote)),
    link,
  ];
  const more = [
    extra("Daftar", () =>
      run(
        inside(nodes.list_item)
          ? liftListItem(nodes.list_item)
          : wrapInList(nodes.bullet_list),
      ),
    ),
    extra("Urungkan", () => run(undo)),
    extra("Ulangi", () => run(redo)),
  ];
  const mode = extra("Mode teks", () => switchMode(holder.hidden));
  function switchMode(visual) {
    if (visual) {
      try {
        view.updateState(state());
      } catch {
        return toast("Periksa gambar naskah. Gunakan foto dari pustaka.");
      }
    }
    holder.hidden = !visual;
    body.hidden = visual;
    body.required = !visual;
    more.forEach((b) => (b.hidden = !visual));
    mode.textContent = visual ? "Mode teks" : "Mode visual";
  }
  switchMode(true);
  body.onchange = () => {
    if (!holder.hidden) switchMode(true);
  };
  body.addEventListener("draftrestored", () => {
    if (!holder.hidden) switchMode(true);
  });
  form.addEventListener("reset", () =>
    queueMicrotask(() => {
      if (!holder.hidden) switchMode(true);
      progress();
    }),
  );
  form.querySelectorAll("[data-mark],[data-inline]").forEach((b) => {
    const old = b.onclick;
    b.onmousedown = (event) => {
      if (!holder.hidden) event.preventDefault();
    };
    b.onclick = () => {
      if (holder.hidden || b.dataset.mark === "5") return old();
      if (!b.dataset.inline) return actions[+b.dataset.mark]();
      const image = nodes.image.create({
        src: b.dataset.inline,
        alt: b.title || "Foto",
      });
      view.dispatch(
        view.state.tr
          .replaceSelectionWith(nodes.paragraph.create(null, image))
          .scrollIntoView(),
      );
      $("#inlinePhotos").hidden = true;
      view.focus();
    };
  });
}
