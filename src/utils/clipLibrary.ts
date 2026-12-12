type Clip = typeof import("../content/clips.json")["videos"][number];
function runtime(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
class ClipLibrary extends HTMLElement {
  private controller?: AbortController;
  disconnectedCallback() {
    this.controller?.abort();
  }
  connectedCallback() {
    this.controller = new AbortController();
    const { signal } = this.controller;
    const find = <T extends HTMLElement = HTMLElement>(s: string) =>
      this.querySelector<T>(s)!;
    if (import.meta.env.DEV && find("[data-sync]")) {
      const single = find<HTMLButtonElement>("[data-import]");
      const sync = async (bv = "") => {
        const btn = find<HTMLButtonElement>("[data-sync]"),
          status = find("[data-sync-status]");
        btn.disabled = single.disabled = true;
        status.textContent = "正在核对合集…";
        try {
          const endpoint = "/__local/content?key=clips";
          const headers = { "Content-Type": "application/json" };
          const response = await fetch(`/__local/sync-clips?bv=${bv}`, {
            method: "POST",
            headers,
            body: "{}",
          });
          if (!response.ok) throw Error(await response.text());
          const incoming: Clip[] = await response.json();
          const { source, revision } = await (await fetch(endpoint)).json();
          const { videos }: { videos: Clip[] } = JSON.parse(source);
          const existing = new Set(videos.map((v) => v.bvid));
          const additions = incoming.filter((v) => !existing.has(v.bvid));
          if (!additions.length) {
            status.textContent = "已是最新，无新增视频。";
            return;
          }
          if (
            !confirm(
              bv
                ? `添加《${additions[0].title}》到本地专栏？`
                : `新增 ${additions.length} 条视频，保留已有条目和手动修改？`,
            )
          ) {
            status.textContent = "已取消";
            return;
          }
          const result = await fetch(endpoint, {
            method: "POST",
            headers,
            body: JSON.stringify({
              source:
                JSON.stringify({ videos: [...additions, ...videos] }, null, 2) +
                "\n",
              revision,
            }),
          });
          if (!result.ok) throw Error(await result.text());
          location.reload();
        } catch (e) {
          status.textContent = e instanceof Error ? e.message : "同步失败";
        } finally {
          btn.disabled = single.disabled = false;
        }
      };
      find("[data-sync]").onclick = () => void sync();
      single.onclick = () => {
        const bv = find<HTMLInputElement>("[data-bv]")
          .value.trim()
          .match(/(?:^|\/)(BV[a-zA-Z0-9]{10})(?=$|[/?#])/)?.[1];
        if (!bv) {
          find("[data-sync-status]").textContent =
            "请填写 BV 号或完整视频地址。";
          return;
        }
        void sync(bv);
      };
    }
    const clips: Clip[] = JSON.parse(this.dataset.videos || "[]");
    if (!clips.length) return;
    const grid = find("[data-grid]"),
      frame = find<HTMLIFrameElement>("iframe");
    const search = find<HTMLInputElement>('input[type="search"]'),
      order = find<HTMLSelectElement>("[data-order]");
    const filters = [
      ...this.querySelectorAll<HTMLSelectElement>("[data-filter]"),
    ];
    let limit = 12,
      current = "";
    function mark() {
      for (const link of grid.querySelectorAll("a")) {
        if (link.dataset.bv === current)
          link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      }
    }
    function select() {
      const id = new URL(location.href).searchParams.get("v");
      const clip =
        clips.find((v) => v.bvid === id) ??
        clips.find((v) => v.featured) ??
        clips[0];
      find("[data-note]").textContent =
        id && id !== clip.bvid ? "此视频未收录，已显示默认视频。" : "";
      if (current === clip.bvid) return;
      current = clip.bvid;
      frame.src =
        "https://player.bilibili.com/player.html?isOutside=true&bvid=" +
        encodeURIComponent(current) +
        "&page=1&autoplay=0&danmaku=0";
      frame.title = clip.title;
      find("[data-title]").textContent = clip.title;
      find("[data-meta]").textContent = [
        clip.date,
        clip.station,
        clip.kind,
        clip.duration ? runtime(clip.duration) : "",
      ]
        .filter(Boolean)
        .join(" · ");
      find<HTMLAnchorElement>("[data-source]").href =
        `https://www.bilibili.com/video/${current}/`;
      mark();
    }
    function render() {
      const term = search.value.trim().toLowerCase();
      const results = clips.filter(
        (v) =>
          filters.every(
            (f) => !f.value || v[f.dataset.filter as keyof Clip] === f.value,
          ) &&
          (order.value !== "featured" || v.featured) &&
          [v.title, v.station, v.kind, v.bvid, v.season]
            .join(" ")
            .toLowerCase()
            .includes(term),
      );
      results.sort((a, b) =>
        order.value === "old"
          ? a.date.localeCompare(b.date)
          : b.date.localeCompare(a.date),
      );
      const grouped = order.value === "group";
      const groups = new Map<string, Clip[]>();
      for (const v of results) {
        const name = grouped ? `${v.season} · ${v.station || "其他切片"}` : "";
        if (!groups.has(name)) groups.set(name, []);
        groups.get(name)?.push(v);
      }
      grid.replaceChildren();
      let shown = 0;
      for (const [name, rows] of groups) {
        if (shown >= limit) break;
        if (name) {
          const heading = document.createElement("h3");
          heading.className =
            "col-span-full border-b border-base-content/15 pb-2 font-bold";
          heading.textContent = `${name} · ${rows.length} 条`;
          grid.append(heading);
        }
        for (const v of rows) {
          if (shown >= limit) break;
          const card = find<HTMLTemplateElement>(
            "template",
          ).content.firstElementChild?.cloneNode(true) as HTMLAnchorElement;
          card.href = `?v=${v.bvid}`;
          card.dataset.bv = v.bvid;
          card.title = v.title;
          const img = card.querySelector("img")!;
          img.onerror = () => {
            img.hidden = true;
          };
          if (v.cover)
            img.src =
              /^https:\/\/i\d+\.hdslb\.com\/bfs\/archive\/.+\.(jpg|png|jpeg)$/i.test(
                v.cover,
              )
                ? `${v.cover}@672w_378h_1c.webp`
                : v.cover;
          else img.hidden = true;
          card.querySelector("strong")!.textContent = v.title;
          card.querySelector("[data-length]")!.textContent = v.duration
            ? runtime(v.duration)
            : "";
          card.querySelector("[data-info]")!.textContent = [
            v.date,
            v.station,
            v.kind,
          ]
            .filter(Boolean)
            .join(" · ");
          grid.append(card);
          shown++;
        }
      }
      mark();
      find("[data-count]").textContent = results.length
        ? `已显示 ${shown} / ${results.length} 条`
        : "没有匹配的视频，试试其他条件。";
      find("[data-more]").hidden = shown >= results.length;
    }
    grid.onclick = (e) => {
      const a = (e.target as Element).closest("a");
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (a.dataset.bv !== current)
        history.pushState(history.state, "", a.href);
      select();
      frame.scrollIntoView({ block: "start" });
    };
    const reset = () => {
      limit = 12;
      render();
    };
    search.oninput = reset;
    for (const control of [...filters, order]) control.onchange = reset;
    find("[data-clear]").onclick = () => {
      search.value = "";
      for (const el of [...filters, order]) el.selectedIndex = 0;
      reset();
    };
    find("[data-more]").onclick = () => {
      limit += 12;
      render();
    };
    find("[data-share]").onclick = async () => {
      const url = `${location.origin + location.pathname}?v=${current}`;
      try {
        await navigator.clipboard.writeText(url);
        find("[data-note]").textContent = "已复制站内视频链接。";
      } catch {
        find("[data-note]").textContent = url;
      }
    };
    window.addEventListener("popstate", select, { signal });
    select();
    render();
  }
}
if (!customElements.get("clip-library"))
  customElements.define("clip-library", ClipLibrary);
