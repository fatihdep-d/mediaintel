function createReader({
  $,
  esc,
  icon,
  map,
  published,
  seed,
  sheet,
  toast,
  cfg,
}) {
  const shareable = (s) => !!s;
  const optimized = (src) =>
    src?.startsWith("/assets/") ? src.replace(/\.jpg$/, ".webp") : src;
  const readIds = () => {
    try {
      return (localStorage.getItem("mi.recent") || "").split(",").map(Number).filter(Boolean);
    } catch { return []; }
  };
  const recent = () =>
    readIds()
      .map((id) => published.find((s) => s.id === id))
      .filter(Boolean);
  function remember(id) {
    try {
      localStorage.setItem(
        "mi.recent",
        [id, ...readIds().filter((i) => i !== id)].slice(0, 25).join(","),
      );
    } catch {}
  }
  function slot(name, position="after") {
    if((cfg.positions?.[name]||"after")!==position)return "";
    if (
      !cfg.online ||
      !cfg.publisher ||
      !cfg.ads[name] ||
      localStorage.getItem("mi.google") !== "yes"
    )
      return "";
    return `<aside class="adSpace placement-${name}" aria-label="Iklan"><small>Iklan</small><ins class="adsbygoogle" style="display:block" data-ad-client="${esc(cfg.publisher)}" data-ad-slot="${esc(cfg.ads[name])}" data-ad-format="auto" data-full-width-responsive="true"></ins></aside>`;
  }
  const position = (s) =>
    `object-position:${Number(s.x ?? 50)}% ${Number(s.y ?? 50)}%`;
  const picture = (s, priority = false) =>
    `<img src="${esc(optimized(s.image))}" ${!priority && s.image?.startsWith("/assets/") ? `srcset="${esc(s.image.replace(/\.jpg$/, ".thumb.webp"))} 480w, ${esc(optimized(s.image))} 1024w" sizes="(max-width:600px) 94vw, (max-width:850px) 60vw, 400px"` : ""} style="${position(s)}" alt="" decoding="async" ${priority ? 'fetchpriority="high"' : 'loading="lazy"'}>`;
  function gallery(s) {
    const items = [
      {
        image: s.image,
        label: s.caption || s.title,
        credit:
          s.credit ||
          (!s.image.startsWith("/assets/") ? "Unggahan redaksi" : "Unsplash"),
      },
      ...(s.gallery || [])
        .filter((k) => seed.photos[k])
        .map((k) => ({
          image: "/assets/" + k + ".jpg",
          label: seed.photos[k],
          credit: "Unsplash",
        })),
    ];
    const thumbs =
      items.length > 1
        ? `<div class="photoStrip">${map(items, (item, i) => `<button type="button" data-view="${i}" aria-label="Buka foto ${i + 1}">${picture(item)}</button>`)}<small>${items.length} foto</small></div>`
        : "";
    return (
      `<figure><button class="expandPhoto" data-view="0" aria-label="Perbesar foto berita"><img class="cover" fetchpriority="high" style="${position(s)}" src="${esc(optimized(s.image))}" alt="${esc(items[0].label)}"><span>${icon("camera")} ${items.length}</span></button><figcaption>${esc(s.caption || "Foto ilustrasi")} · ${esc(items[0].credit)}</figcaption>${thumbs}</figure>` +
      sheet(
        "viewer",
        "Foto berita",
        `<div class="galleryImages">${map(items, (item, i) => `<figure hidden><img loading="lazy" src="${esc(item.image)}" alt="${esc(item.label)}"><figcaption>${esc(item.label)} · ${esc(item.credit)}</figcaption></figure>`)}</div>${items.length > 1 ? '<div class="flex"><button data-step="-1" aria-label="Foto sebelumnya">' + icon("arrow-left") + '</button><output aria-live="polite"></output><button data-step="1" aria-label="Foto selanjutnya">' + icon("arrow-right") + "</button></div>" : ""}`,
      )
    );
  }
  function setup() {
    const active = $(".dock .links .active");
    if (active) {
      active.setAttribute("aria-current", "page");
      const reveal = () => {
        const el = active.parentElement;
        if (active.offsetLeft > el.clientWidth - active.offsetWidth)
          el.scrollLeft =
            active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2;
      };
      document.fonts.ready.then(reveal);
    }
    const chips = $(".hotTopics");
    if (chips) {
      const btn = $("#scrollTopics");
      const sync = () => {
        btn.hidden = chips.scrollWidth <= chips.clientWidth;
        const end =
          chips.scrollLeft + chips.clientWidth >= chips.scrollWidth - 3;
        btn.classList.toggle("atEnd", end);
        btn.setAttribute(
          "aria-label",
          end ? "Kembali ke topik awal" : "Geser ke topik berikutnya",
        );
      };
      btn.onclick = () =>
        chips.scrollTo({
          left: btn.classList.contains("atEnd")
            ? 0
            : chips.scrollLeft + chips.clientWidth * 0.78,
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
        });
      chips.addEventListener("scroll", sync, { passive: true });
      new ResizeObserver(sync).observe(chips);
      document.fonts.ready.then(sync);
    }
    if ($("#clearRead"))
      $("#clearRead").onclick = () => {
        localStorage.removeItem("mi.recent");
        location.reload();
      };
    const viewer = $("#viewer");
    if (!viewer) return;
    const figures = [...viewer.querySelectorAll("figure")];
    let index = 0;
    function show(n) {
      index = (n + figures.length) % figures.length;
      figures.forEach((f, i) => (f.hidden = i !== index));
      if (viewer.querySelector("output"))
        viewer.querySelector("output").textContent =
          `${index + 1} / ${figures.length}`;
      if (!viewer.open) viewer.showModal();
    }
    document
      .querySelectorAll("[data-view]")
      .forEach((button) => (button.onclick = () => show(+button.dataset.view)));
    viewer
      .querySelectorAll("[data-step]")
      .forEach(
        (button) => (button.onclick = () => show(index + +button.dataset.step)),
      );
    viewer.onkeydown = (e) => {
      if (e.key === "ArrowLeft") show(index - 1);
      if (e.key === "ArrowRight") show(index + 1);
    };
    const native = $("[data-native]");
    if (native && navigator.share) {
      native.hidden = false;
      native.onclick = async () => {
        try {
          await navigator.share({
            title: $(".article h1").textContent,
            url: native.dataset.native,
          });
          $("#share").close();
        } catch (e) {
          if (e.name !== "AbortError")
            toast("Tidak dapat membagikan. Coba salin tautan.");
        }
      };
    }
  }
  return {
    shareable,
    remember,
    recent,
    slot,
    picture,
    position,
    gallery,
    setup,
  };
}
