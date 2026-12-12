import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage();
  const clips = new Map();
  function add(v) {
    const title = v.title.trim(),
      date = new Date((v.pubdate + 28800) * 1000).toISOString().slice(0, 10);
    const kind = /采访|赛后访谈/.test(title)
      ? "赛后采访"
      : /冲刺赛?排位|SQ/.test(title)
        ? "冲刺排位"
        : /冲刺|Sprint/i.test(title)
          ? "冲刺赛"
          : /排位/.test(title)
            ? "排位赛"
            : /正赛/.test(title)
              ? "正赛"
              : /一练|二练|三练|FP[123]/.test(title)
                ? "练习赛"
                : "其他切片";
    const station =
      "巴林马来|巴塞罗那|圣保罗|澳大利亚|中国|日本|巴林|沙特|迈阿密|伊莫拉|摩纳哥|西班牙|加拿大|奥地利|英国|比利时|匈牙利|荷兰|意大利|阿塞拜疆|新加坡|美国|墨西哥|巴西|拉斯维加斯|卡塔尔|阿布扎比"
        .split("|")
        .find((s) => title.includes(s)) ||
      (/巴库/.test(title)
        ? "阿塞拜疆"
        : /蒙扎/.test(title)
          ? "意大利"
          : /上海/.test(title)
            ? "中国"
            : /银石/.test(title)
              ? "英国"
              : /奥斯汀/.test(title)
                ? "美国"
                : "");
    clips.set(v.bvid, {
      bvid: v.bvid,
      title,
      date,
      duration: v.duration,
      cover: v.pic.replace(/^http:/, "https:"),
      season: /回顾25|2025/.test(title) ? "2025" : date.slice(0, 4),
      kind,
      station,
      hidden: false,
      featured: false,
    });
  }
  const bv = process.argv[2];
  if (bv) {
    if (!/^BV[A-Za-z0-9]{10}$/.test(bv)) throw Error("无效 BV 号");
    await page.goto("https://www.bilibili.com/video/" + bv + "/", {
      waitUntil: "domcontentloaded",
    });
    const v = await page.evaluate(() => window.__INITIAL_STATE__?.videoData);
    if (v?.bvid !== bv) throw Error("无法读取此投稿");
    add(v);
    process.stdout.write(JSON.stringify([...clips.values()]));
  } else
    for (let i = 1; i <= 50; i++) {
      const response = page.waitForResponse(
        (r) => {
          const u = new URL(r.url());
          return (
            u.hostname === "api.bilibili.com" &&
            u.pathname.endsWith("/seasons_archives_list") &&
            u.searchParams.get("season_id") === "7941360" &&
            Number(u.searchParams.get("page_num") || 1) === i
          );
        },
        { timeout: 18000 },
      );
      const [res] = await Promise.all([
        response,
        i === 1
          ? page.goto(
              "https://space.bilibili.com/475480857/lists/7941360?type=season",
              { waitUntil: "domcontentloaded" },
            )
          : page
              .getByText("下一页", { exact: true })
              .first()
              .click({ timeout: 8000 }),
      ]);
      const { data, code } = await res.json();
      if (code !== 0 || !data?.archives?.length || data.page.page_num !== i)
        throw Error("合集读取失败");
      for (const v of data.archives) {
        add(v);
      }
      if (i * data.page.page_size >= data.page.total) {
        if (clips.size !== data.page.total) throw Error("合集条数不一致");
        process.stdout.write(
          JSON.stringify(
            [...clips.values()].sort((a, b) => b.date.localeCompare(a.date)),
          ),
        );
        break;
      }
    }
} finally {
  await browser.close();
}
