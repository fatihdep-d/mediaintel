// Single-choice menus. Keep the native control for form data, reset and validation.
(() => {
  const controls = document.querySelectorAll("select:not([multiple])");
  if (!controls.length) return;

  const symbols = {
    channel: "m12 3 10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5",
    status: "M3 6h18 M6 12h12 M9 18h6",
    user: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2",
    cover:
      "M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2z M3 17l6-6 4 4 3-3 5 5 M16 8h.1",
    arrow: "m6 9 6 6 6-6",
    check: "m5 12 4 4L19 6",
  };
  function icon(name) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute("d", symbols[name]);
    svg.append(path);
    return svg;
  }
  const tones = {
    Terbit: "green",
    Selesai: "green",
    Tinjauan: "amber",
    Diperiksa: "amber",
    Revisi: "orange",
    Draf: "slate",
    Terjadwal: "blue",
    Ditugaskan: "blue",
    Arsip: "red",
    Ditolak: "red",
  };
  let opened;
  function close() {
    if (!opened) return;
    const { trigger, list } = opened;
    trigger.setAttribute("aria-expanded", "false");
    trigger.removeAttribute("aria-activedescendant");
    list.setAttribute("aria-hidden", "true");
    opened = null;
  }

  // The popup lives outside the form so it cannot be clipped by a panel.
  function position() {
    if (!opened) return;
    const { trigger, list } = opened;
    const rect = trigger.getBoundingClientRect();
    const viewport = window.visualViewport;
    const x = viewport?.offsetLeft || 0,
      y = viewport?.offsetTop || 0;
    const width = viewport?.width || document.documentElement.clientWidth;
    const height = viewport?.height || window.innerHeight;
    // Respect the sticky navigation and the editor's bottom action bar.
    const dock = document.querySelector(".dock")?.getBoundingClientRect();
    const actions = trigger.form
      ?.querySelector(".composeActions")
      ?.getBoundingClientRect();
    const top = Math.max(y, dock && dock.top <= y ? dock.bottom : y);
    const bottom = Math.min(y + height, actions?.top ?? Infinity);
    const below = bottom - rect.bottom - 16;
    const above = rect.top - top - 16;
    if (rect.bottom <= top || rect.top >= bottom) return close();
    const size = Math.min(width - 20, Math.max(rect.width, 222));
    list.style.width = size + "px";
    list.style.left =
      Math.max(x + 10, Math.min(rect.left, x + width - size - 10)) + "px";
    const limit = 360;
    const up = below < Math.min(list.scrollHeight + 2, limit) && above > below;
    list.dataset.side = up ? "top" : "bottom";
    list.style.maxHeight =
      Math.max(0, Math.min(limit, up ? above : below)) + "px";
    list.style.top =
      (up ? rect.top - 6 - list.offsetHeight : rect.bottom + 6) + "px";
  }
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (
        opened &&
        !opened.trigger.contains(event.target) &&
        !opened.list.contains(event.target)
      )
        close();
    },
    true,
  );
  document.addEventListener("focusin", (event) => {
    if (opened && event.target !== opened.trigger) close();
  });
  window.addEventListener("resize", position);
  window.visualViewport?.addEventListener("resize", position);
  window.visualViewport?.addEventListener("scroll", position);
  document.addEventListener(
    "scroll",
    (event) => {
      if (opened && event.target !== opened.list) position();
    },
    true,
  );
  window.addEventListener("pagehide", close);

  controls.forEach((select, number) => {
    if (select.size > 1 || !select.options.length) return;
    const label = select.closest("label");
    const name =
      select.getAttribute("aria-label") ||
      label?.firstChild?.textContent.trim() ||
      { status: "Status", assignee: "Penulis" }[select.name] ||
      "Pilihan";
    const kind =
      { status: "status", assignee: "user", id: "user", cover: "cover" }[
        select.name
      ] || "channel";
    const trigger = document.createElement("button");
    const list = document.createElement("div");
    const value = document.createElement("span");
    trigger.id = "mi-choice-" + number;
    list.id = trigger.id + "-list";
    list.className = "choiceList";
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", name);
    list.setAttribute("aria-hidden", "true");
    trigger.type = "button";
    trigger.className = "choiceTrigger";
    trigger.setAttribute("role", "combobox");
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-label", name);
    trigger.setAttribute("aria-controls", list.id);
    trigger.setAttribute("aria-expanded", "false");
    if (select.required) trigger.setAttribute("aria-required", "true");
    trigger.append(icon(kind), value, icon("arrow"));
    const options = Array.from(select.options);
    const rows = options.map((option, i) => {
      const row = document.createElement("div");
      row.id = list.id + "-" + i;
      row.setAttribute("role", "option");
      if (option.disabled) row.setAttribute("aria-disabled", "true");
      if (kind === "status") row.dataset.tone = tones[option.value] || "all";
      const text = document.createElement("span");
      text.textContent = option.label;
      row.append(text, icon("check"));
      list.append(row);
      row.addEventListener("click", () => commit(i));
      return row;
    });
    select.before(trigger);
    if (label) {
      label.htmlFor = trigger.id;
      label.after(select);
    }
    select.hidden = true;
    document.body.append(list);
    const menu = { trigger, list };
    let index = -1,
      query = "",
      lastKey = 0;
    function sync() {
      const selected = select.selectedIndex;
      value.textContent = options[selected]?.label || "Pilih";
      trigger.disabled = select.matches(":disabled");
      trigger.title = value.textContent;
      rows.forEach((row, i) =>
        row.setAttribute("aria-selected", String(i === selected)),
      );
    }
    function highlight(i) {
      if (!rows[i] || options[i].disabled) return;
      rows[index]?.classList.remove("is-current");
      index = i;
      const row = rows[i];
      row.classList.add("is-current");
      trigger.setAttribute("aria-activedescendant", row.id);
      const top = row.offsetTop - 6;
      const bottom = row.offsetTop + row.offsetHeight + 6;
      if (top < list.scrollTop) list.scrollTop = top;
      else if (bottom > list.scrollTop + list.clientHeight)
        list.scrollTop = bottom - list.clientHeight;
    }
    function open() {
      close();
      sync();
      if (trigger.disabled) return;
      // WebKit does not always focus a button after a pointer click.
      trigger.focus({ preventScroll: true });
      opened = menu;
      query = "";
      trigger.setAttribute("aria-expanded", "true");
      list.setAttribute("aria-hidden", "false");
      position();
      highlight(select.selectedIndex >= 0 ? select.selectedIndex : 0);
    }
    function commit(i) {
      if (opened !== menu || !options[i] || options[i].disabled) return;
      close();
      trigger.focus({ preventScroll: true });
      if (select.selectedIndex === i) return;
      select.selectedIndex = i;
      sync();
      select.dispatchEvent(new Event("input", { bubbles: true }));
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
    trigger.addEventListener("click", () =>
      opened === menu ? close() : open(),
    );
    list.addEventListener("mousedown", (e) => e.preventDefault());
    trigger.addEventListener("keydown", (event) => {
      const key = event.key;
      if (key === "Tab") {
        if (opened === menu) close();
        return;
      }
      if (key === "Escape" && opened === menu) {
        event.preventDefault();
        close();
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (key === "Enter" || key === " ") {
        event.preventDefault();
        if (!event.repeat) opened === menu ? commit(index) : open();
        return;
      }
      const move = ["ArrowDown", "ArrowUp", "Home", "End"].includes(key);
      if (!move && key.length !== 1) return;
      event.preventDefault();
      if (opened !== menu) open();
      if (move) {
        const step = key === "ArrowUp" || key === "End" ? -1 : 1;
        let i =
          key === "Home" ? 0 : key === "End" ? rows.length - 1 : index + step;
        while (options[i]?.disabled) i += step;
        highlight(i);
      } else {
        const time = performance.now();
        query = (time - lastKey < 650 ? query : "") + key.toLowerCase();
        lastKey = time;
        highlight(
          options.findIndex(
            (o) => !o.disabled && o.label.toLowerCase().startsWith(query),
          ),
        );
      }
    });
    select.addEventListener("change", sync);
    select.addEventListener("invalid", (e) => {
      e.preventDefault();
      trigger.focus();
      open();
    });
    select.form?.addEventListener("reset", () => queueMicrotask(sync));
    window.addEventListener("pageshow", sync);
    sync();
  });
})();
