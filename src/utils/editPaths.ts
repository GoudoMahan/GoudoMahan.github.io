/**
 * 就地编辑的路径构造。
 *
 * 页面渲染时会按显示开关、排序规则过滤或重排条目，数组下标可能和源文件不一致。
 * 这里统一按条目的稳定标识（id、标题、地址）回到源文件里取下标，
 * 保证标记指向的字段和写入的文件位置一致。
 */

import {
  SITE_MENU,
  USER_FOOTER_SOCIAL_ICONS,
  USER_SIDEBAR_SOCIAL_ICONS,
} from "@config";
import rawNovel from "@/content/novel.json";
import rawProjects from "@/content/projects.json";
import rawPages from "@/content/site-pages.json";

const join = (base: string, field?: string) =>
  field ? `${base}.${field}` : base;

function at<T>(
  list: readonly T[],
  base: string,
  match: (item: T) => boolean,
  field?: string,
) {
  const index = list.findIndex(match);
  return index < 0 ? "" : join(`${base}.${index}`, field);
}

/* ---------- 作品 ---------- */

type RawGroup = { id: string; items: { id: string }[] };
const groups = rawProjects as RawGroup[];
const groupIndex = (groupId: string) =>
  groups.findIndex((group) => group.id === groupId);

export const projectGroupsPath = () => "projects#";

export function projectGroupPath(groupId: string, field?: string) {
  const index = groupIndex(groupId);
  return index < 0 ? "" : join(`projects#${index}`, field);
}

export function projectItemsPath(groupId: string) {
  const index = groupIndex(groupId);
  return index < 0 ? "" : `projects#${index}.items`;
}

export function projectItemPath(
  groupId: string,
  itemId: string,
  field?: string,
) {
  const index = groupIndex(groupId);
  if (index < 0) return "";
  return at(
    groups[index].items,
    `projects#${index}.items`,
    (item) => item.id === itemId,
    field,
  );
}

/* ---------- 页面文字 ---------- */

type RawItem = Record<string, unknown>;
const pages = rawPages as Record<string, Record<string, unknown>>;

export function pagePath(section: string, field?: string) {
  return join(`pages#${section}`, field);
}

export function pageListPath(section: string, list: string) {
  return `pages#${section}.${list}`;
}

function pageItem(
  section: string,
  list: string,
  match: (item: RawItem) => boolean,
  field?: string,
) {
  const items = pages[section]?.[list];
  if (!Array.isArray(items)) return "";
  return at(items as RawItem[], `pages#${section}.${list}`, match, field);
}

export const homeActionPath = (label: string, field?: string) =>
  pageItem("home", "actions", (item) => item.label === label, field);

export const aboutActionPath = (label: string, field?: string) =>
  pageItem("about", "actions", (item) => item.label === label, field);

export const keywordPath = (title: string, field?: string) =>
  pageItem("about", "keywords", (item) => item.title === title, field);

export const skillPath = (name: string, field?: string) =>
  pageItem("about", "skills", (item) => item.name === name, field);

export const competitionPath = (id: string, field?: string) =>
  pageItem("about", "competitions", (item) => item.id === id, field);

export const competitionResultsPath = (id: string) => {
  const base = competitionPath(id);
  return base ? `${base}.results` : "";
};

export const friendPath = (name: string, field?: string) =>
  pageItem("friends", "items", (item) => item.name === name, field);

/* ---------- 站点、导航与社交 ---------- */

type RawMenu = {
  id: string;
  href: string;
  subItems?: { id: string; href: string }[];
};
const menu = SITE_MENU as unknown as RawMenu[];
const menuIndex = (href: string) =>
  menu.findIndex((item) => item.href === href);

export const settingPath = (field: string) => `settings#${field}`;

export const menuItemsPath = () => "settings#site.menu";

export function menuPath(href: string, field?: string) {
  return at(menu, "settings#site.menu", (item) => item.href === href, field);
}

export function subItemsPath(parentHref: string) {
  const index = menuIndex(parentHref);
  return index < 0 ? "" : `settings#site.menu.${index}.subItems`;
}

export function subMenuPath(parentHref: string, href: string, field?: string) {
  const index = menuIndex(parentHref);
  if (index < 0) return "";
  const subItems = menu[index].subItems ?? [];
  return at(
    subItems,
    `settings#site.menu.${index}.subItems`,
    (item) => item.href === href,
    field,
  );
}

type RawSocial = { title: string };
const sidebarSocial = USER_SIDEBAR_SOCIAL_ICONS as unknown as RawSocial[];
const footerSocial = USER_FOOTER_SOCIAL_ICONS as unknown as RawSocial[];

export const sidebarSocialListPath = () => "settings#user.sidebar.social";
export const footerSocialListPath = () => "settings#user.footer.social";

export const sidebarSocialPath = (title: string, field?: string) =>
  at(
    sidebarSocial,
    "settings#user.sidebar.social",
    (item) => item.title === title,
    field,
  );

export const footerSocialPath = (title: string, field?: string) =>
  at(
    footerSocial,
    "settings#user.footer.social",
    (item) => item.title === title,
    field,
  );

/* ---------- 小说专栏 ---------- */

const novel = rawNovel as { works: { id: string }[] };

export const novelSeriesPath = (field: string) => `novel#series.${field}`;

export const novelWorksPath = () => "novel#works";

export function novelWorkPath(workId: string, field?: string) {
  return at(novel.works, "novel#works", (work) => work.id === workId, field);
}

/* ---------- Markdown 文档 ---------- */

const stripExtension = (id: string) => id.replace(/\.mdx?$/i, "");

export const postKey = (id: string) => `post:${stripExtension(id)}`;

export const postFieldPath = (id: string, field: string) =>
  `${postKey(id)}#${field}`;

export const chapterKey = (work: string, chapterId: string) =>
  `chapter:${work}/${chapterId}`;

export const chapterFieldPath = (
  work: string,
  chapterId: string,
  field: string,
) => `${chapterKey(work, chapterId)}#${field}`;
