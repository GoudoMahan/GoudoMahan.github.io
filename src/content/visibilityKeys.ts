/**
 * 可见性单元的键名约定。
 * 这里只放纯数据与纯函数，页面与本地编辑器共用，保证两边算出的键完全一致。
 *
 * 键的形态：
 *   page:<页面>            整页，隐藏后不构建
 *   nav:<id>               导航菜单项
 *   widget:<组件>          侧栏、页脚、文章页里的固定组件
 *   block:<页面>/<区块>     页面内的固定区块
 *   item:<集合>/<标识>      数据文件里的具体条目
 */

export type VisibilityKind = "page" | "nav" | "widget" | "block" | "item";

export type MenuLike = {
  id: string;
  text: string;
  href: string;
  subItems?: MenuLike[];
};

export const PAGE_UNITS = [
  { key: "page:home", label: "首页", path: "/", route: "/" },
  { key: "page:about", label: "关于", path: "/about", route: "/about" },
  { key: "page:project", label: "作品页", path: "/project", route: "/project" },
  { key: "page:friend", label: "友链", path: "/friend", route: "/friend" },
  {
    key: "page:blog",
    label: "文章列表",
    path: "/blog",
    route: "/blog/[...page]",
  },
  {
    key: "page:blog/archives",
    label: "文章归档",
    path: "/blog/archives",
    route: "/blog/archives",
  },
  {
    key: "page:blog/categories",
    label: "分类总览",
    path: "/blog/categories",
    route: "/blog/categories",
  },
  {
    key: "page:blog/tags",
    label: "标签总览",
    path: "/blog/tags",
    route: "/blog/tags",
  },
  {
    key: "page:blog/search",
    label: "站内搜索",
    path: "/blog/search",
    route: "/blog/search",
  },
  { key: "page:anime", label: "追番", path: "/anime", route: "/anime" },
  { key: "page:novel", label: "小说专栏首页", path: "/novel", route: "/novel" },
] as const;

/** 整页单元对应的源文件，构建时用来识别被隐藏的页面入口。 */
export const PAGE_COMPONENTS: Record<string, string> = {
  "page:home": "src/pages/index.astro",
  "page:about": "src/pages/about.astro",
  "page:project": "src/pages/project.astro",
  "page:friend": "src/pages/friend.astro",
  "page:blog": "src/pages/blog/[...page].astro",
  "page:blog/archives": "src/pages/blog/archives.astro",
  "page:blog/categories": "src/pages/blog/categories.astro",
  "page:blog/tags": "src/pages/blog/tags.astro",
  "page:blog/search": "src/pages/blog/search.astro",
  "page:anime": "src/pages/anime.astro",
  "page:novel": "src/pages/novel/index.astro",
};

export const WIDGET_UNITS = [
  { key: "widget:navbar", label: "移动端导航栏" },
  { key: "widget:profile", label: "侧栏头像与菜单" },
  { key: "widget:search", label: "侧栏搜索框" },
  { key: "widget:toolbar", label: "侧栏工具按钮（标签 / 分类 / 归档 / 主题）" },
  { key: "widget:toc", label: "侧栏目录" },
  { key: "widget:mobile-toc", label: "移动端目录" },
  { key: "widget:footer-social", label: "页脚关注链接" },
  { key: "widget:footer-credit", label: "页脚主题与版权" },
  { key: "widget:post-info", label: "文章日期与字数" },
  { key: "widget:post-filter", label: "文章分类与标签" },
  { key: "widget:license", label: "文章版权与分享" },
  { key: "widget:comments", label: "文章评论区" },
] as const;

export const BLOCK_UNITS = [
  { key: "block:home/hero", label: "首页 · 头像与简介" },
  { key: "block:home/projects", label: "首页 · 精选作品" },
  { key: "block:home/anime", label: "首页 · 最近在看" },
  { key: "block:home/tools", label: "首页 · 常用工具" },
  { key: "block:home/recent", label: "首页 · 最近文章" },
  { key: "block:about/profile", label: "关于 · 头像与简介" },
  { key: "block:about/keywords", label: "关于 · 个人关键词" },
  { key: "block:about/skills", label: "关于 · 技能栈" },
  { key: "block:about/competitions", label: "关于 · 竞赛经历" },
  { key: "block:friend/list", label: "友链 · 列表" },
  { key: "block:project/novel-entry", label: "作品页 · 小说入口" },
  { key: "block:project/clips-entry", label: "作品页 · 胡闹P房切片" },
  { key: "block:novel/intro", label: "专栏 · 头部介绍" },
  { key: "block:novel/catalog", label: "专栏 · 作品目录" },
  { key: "block:novel/notice", label: "专栏 · 阅读说明" },
  { key: "block:novel/cover", label: "作品页 · 封面图" },
  { key: "block:novel/synopsis", label: "作品页 · 剧情梗概" },
  { key: "block:novel/chapters", label: "作品页 · 章节目录与正文" },
  { key: "block:novel/gallery", label: "作品页 · 本篇配图" },
] as const;

/** 把链接规整成可比较的站内路径；站外链接原样返回。 */
export function normalizePath(href: string): string {
  const trimmed = href.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return trimmed;
  const stripped = trimmed.replace(/\/+$/, "");
  return stripped || "/";
}

/** 某个链接指向的整页单元；指向站外或未登记的地址时返回 undefined。 */
export function pageKeyForPath(href: string): string | undefined {
  const path = normalizePath(href);
  return PAGE_UNITS.find((unit) => unit.path === path)?.key;
}

/**
 * 给菜单项生成稳定的键。
 * 菜单里存在重复 id，所以重复时依次用地址、序号区分；
 * 调整菜单顺序不会改变键，只有改 id 或地址才会变。
 */
export function navKeyList(menu: MenuLike[]) {
  const used = new Set<string>();
  const unique = (base: string, href: string) => {
    const path = normalizePath(href);
    let key = base;
    if (used.has(key)) key = `${base}@${path}`;
    for (let n = 2; used.has(key); n += 1) key = `${base}@${path}#${n}`;
    used.add(key);
    return key;
  };

  return menu.map((item) => ({
    item,
    key: unique(`nav:${item.id}`, item.href),
    subItems: (item.subItems ?? []).map((sub) => ({
      item: sub,
      key: unique(`nav:${item.id}/${sub.id}`, sub.href),
    })),
  }));
}

/** 文章条目的键。传入内容集合条目的 id（带扩展名也没关系）。 */
export function postKey(id: string): string {
  return `item:post/${id.replace(/\.mdx?$/i, "")}`;
}

export const novelWorkKey = (id: string) => `item:novel-work/${id}`;
export const novelChapterKey = (work: string, chapterId: string) =>
  `item:novel-chapter/${work}/${chapterId}`;
export const projectGroupKey = (id: string) => `item:project-group/${id}`;
export const projectItemKey = (id: string) => `item:project/${id}`;
export const friendItemKey = (name: string) => `item:friend/${name}`;
export const competitionKey = (id: string) => `item:competition/${id}`;
export const keywordKey = (title: string) => `item:keyword/${title}`;
export const skillKey = (name: string) => `item:skill/${name}`;
export const homeActionKey = (label: string) => `item:home-action/${label}`;
export const aboutActionKey = (label: string) => `item:about-action/${label}`;
export const sidebarSocialKey = (title: string) =>
  `item:social-sidebar/${title}`;
export const footerSocialKey = (title: string) => `item:social-footer/${title}`;
