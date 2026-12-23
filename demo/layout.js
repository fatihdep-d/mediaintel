function createLayout({ admin, icon, map, form, button, logo, sheet, q }) {
  const groups = [
    [
      "Ruang kerja",
      [
        ["ringkasan", "layout-dashboard", "Dashboard"],
        ["statistik", "trending-up", "Statistik"],
        ["berita", "newspaper", "Berita"],
        ["kalender", "calendar-days", "Kalender editorial"],
        ["notifikasi", "bell", "Notifikasi"],
      ],
    ],
    [
      "Redaksi",
      [
        ["laporan", "megaphone", "Laporan warga"],
        ["media", "camera", "Pustaka media"],
        ...(admin
          ? [
              ["tinjauan", "file-text", "Tinjauan"],
              ["komentar", "message-square", "Komentar"],
              ["kanal", "tags", "Kanal"],
              ["mendesak", "megaphone", "Berita mendesak"],
            ]
          : []),
      ],
    ],
    [
      "Pengelolaan",
      [
        ...(admin
          ? [
              ["tim", "users", "Tim redaksi"],
              ["pengaturan", "settings", "Profil & kontak"],
              ["iklan", "chart-no-axes-combined", "Iklan & Google"],
              ["cadangan", "shield-check", "Cadangan data"],
              ["aktivitas", "clock-3", "Aktivitas"],
            ]
          : []),
        ["akun", "circle-user-round", "Akun"],
      ],
    ],
  ];
  const menu = groups.flatMap((g) => g[1]);
  const logout = form(
    "logout",
    button(
      icon("log-out") + " Keluar",
      "",
      "exitDesk",
      "Keluar dari akun? Cadangan lokal di perangkat ini akan dihapus. Pastikan draf penting sudah disimpan ke server.",
    ),
    "exitForm",
  );
  const active = (page, k) =>
    page === k ? 'class="on" aria-current="page"' : "";
  const side = (page) =>
    `<div class="side">${logo}<nav aria-label="Navigasi ruang kerja">${map(groups, ([heading, items]) => `<span class="sideHeading">${heading}</span>${map(items, ([k, i, t]) => `<a href="/ruang/${k}" ${active(page, k)}>${icon(i)} ${t}</a>`)}`)}</nav><div class="sideFoot"><a href="/">${icon("arrow-left")} Buka portal</a>${logout}</div></div>`;
  function mobile(page) {
    const entries = [
      ["ringkasan", "layout-dashboard", "Dasbor"],
      ["berita", "newspaper", "Berita"],
      ["tulis", "pen-line", "Tulis"],
      admin
        ? ["tinjauan", "file-text", "Tinjauan"]
        : ["laporan", "megaphone", "Tugas"],
    ];
    return (
      sheet(
        "deskMenu",
        "Menu " + (admin ? "Admin" : "Redaksi"),
        side(page),
        "fromLeft",
      ) +
      `<nav class="deskDock" aria-label="Akses cepat">${map(entries, ([k, i, t]) => `<a href="/ruang/${k}" ${active(page, k)}><span>${icon(i)}</span>${t}</a>`)}<button type="button" data-panel="deskMenu" aria-haspopup="dialog" ${entries.some(([k]) => k === page) ? "" : 'class="on"'}><span>${icon("menu")}</span>Menu</button></nav>`
    );
  }
  const empty = (title, tip, url, action) =>
    `<div class="empty emptyDesk">${icon("file-text")}<h3>${title}</h3><p>${tip}</p>${url ? `<a class="btn light" href="${url}">${action}</a>` : ""}</div>`;
  function filterForms() {
    // A vertical scrollbar can change WebKit's media-query result at the
    // breakpoint. Use the full viewport so hiding a form cannot reopen it.
    const compact = () => window.innerWidth <= 760;
    document
      .querySelectorAll(
        ".filters form.tools, form.storyFilters, form.reportFilters, form.deskFilters",
      )
      .forEach((f, i) => {
        const count = [...f.elements].filter(
          (e) => e.name && e.type !== "hidden" && q.get(e.name),
        ).length;
        const toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "btn light filterToggle";
        f.id = "filterPanel" + i;
        f.classList.add("filterPanel");
        toggle.setAttribute("aria-controls", f.id);
        toggle.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 6h8m4 0h6M3 18h3m4 0h11"/><circle cx="13" cy="6" r="2"/><circle cx="8" cy="18" r="2"/></svg>Filter${count ? " <span>" + count + "</span>" : ""}${icon("chevron-right")}`;
        f.before(toggle);
        if (!f.querySelector("a")) {
          const reset = document.createElement("a");
          reset.href = location.pathname;
          reset.textContent = "Reset filter";
          f.append(reset);
        }
        let opened = false;
        function sync() {
          f.classList.toggle("compactFilters", compact());
          f.hidden = compact() && !opened;
          toggle.hidden = !compact();
          toggle.setAttribute("aria-expanded", String(!f.hidden));
        }
        toggle.onclick = () => {
          opened = !opened;
          sync();
        };
        f.addEventListener("keydown", (e) => {
          if (
            compact() &&
            e.key === "Escape" &&
            !e.defaultPrevented &&
            !f.querySelector("[aria-expanded=true]")
          ) {
            opened = false;
            sync();
            toggle.focus();
          }
        });
        window.addEventListener("resize", sync);
        sync();
      });
  }
  function setup() {
    const paper = document.querySelector(".paper");
    if (paper && window.visualViewport) {
      const adjust = () =>
        paper.classList.toggle(
          "keyboardOpen",
          innerHeight - window.visualViewport.height > 160 &&
            window.visualViewport.scale === 1,
        );
      visualViewport.addEventListener("resize", adjust);
      adjust();
    }
    filterForms();
    const desk = document.getElementById("deskMenu");
    function reveal(container) {
      const current = container?.querySelector(".on");
      if (!current) return;
      const pos = current.getBoundingClientRect(),
        bounds = container.getBoundingClientRect();
      if (pos.bottom > bounds.bottom || pos.top < bounds.top)
        container.scrollTop +=
          pos.top - bounds.top - container.clientHeight / 2;
    }
    reveal(document.querySelector(".sideHost nav"));
    desk?.addEventListener("toggle", () => {
      if (desk.open) reveal(desk.querySelector("nav"));
    });
    document.querySelectorAll(".statsTable table").forEach((table) => {
      const columns = Array.from(
        table.querySelectorAll("th"),
        (th) => th.textContent,
      );
      for (const row of table.tBodies[0].rows)
        Array.from(row.cells).forEach(
          (cell, i) => (cell.dataset.column = columns[i]),
        );
    });
    // Keep the current page in place on fast navigation and history restores.
    const loading = document.createElement("div");
    loading.className = "pageLoading";
    loading.hidden = true;
    loading.setAttribute("role", "status");
    loading.setAttribute("aria-label", "Memuat halaman");
    loading.innerHTML =
      '<div class="skeleton"><div></div><div></div><div></div></div>';
    document.body.append(loading);
    let waiting, expire;
    function clear() {
      clearTimeout(waiting);
      clearTimeout(expire);
      loading.hidden = true;
    }
    function start() {
      clear();
      waiting = setTimeout(() => {
        document.querySelector("dialog[open]")?.close();
        loading.hidden = false;
      }, 240);
      expire = setTimeout(clear, 12000);
    }
    window.addEventListener("pageshow", clear);
    window.addEventListener("pagehide", clear);
    if (window.navigation) {
      navigation.addEventListener("navigate", (event) => {
        if (
          event.hashChange ||
          event.downloadRequest != null ||
          event.destination.sameDocument ||
          new URL(event.destination.url).origin !== location.origin
        )
          return;
        start();
        event.signal.addEventListener("abort", clear, { once: true });
      });
    }
    window.addEventListener("click", (event) => {
      const a = event.target.closest("a[href]");
      if (
        a &&
        !event.defaultPrevented &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey &&
        !event.altKey &&
        event.button === 0 &&
        !a.target &&
        !a.hasAttribute("download") &&
        a.origin === location.origin &&
        (a.pathname !== location.pathname || a.search !== location.search)
      )
        start();
    });
    window.addEventListener("submit", (e) => {
      if (!e.defaultPrevented) start();
    });
  }
  return { menu, side, mobile, empty, setup, logout };
}
