import visibilityData from "./visibility.json";
import { type MenuLike, navKeyList, pageKeyForPath } from "./visibilityKeys";

/**
 * 全站显示开关。
 *
 * 开关只写在 src/content/visibility.json 的 hidden 数组里，
 * 页面、组件与本地编辑器都读这一份，避免出现第二套真相。
 * 键名约定见 visibilityKeys.ts。
 *
 * 隐藏只在构建与发布时生效：本地预览始终显示全部内容，方便检查。
 */

const hidden = new Set<string>(
  Array.isArray((visibilityData as { hidden?: unknown }).hidden)
    ? (visibilityData as { hidden: unknown[] }).hidden.filter(
        (key): key is string => typeof key === "string",
      )
    : [],
);

const enforced = import.meta.env?.PROD === true;

export function isHidden(key: string): boolean {
  return enforced && hidden.has(key);
}

export function isVisible(key: string): boolean {
  return !isHidden(key);
}

/**
 * 链接指向的整页被隐藏时返回 false。
 * 用于导航与站内入口，避免出现指向不存在页面的死链。
 */
export function isPathVisible(href: string): boolean {
  const key = pageKeyForPath(href);
  return key === undefined || !isHidden(key);
}

/** 过滤掉被隐藏的条目，保留原有顺序。 */
export function visibleItems<T>(items: T[], keyOf: (item: T) => string): T[] {
  if (!enforced) return items;
  return items.filter((item) => !hidden.has(keyOf(item)));
}

/**
 * 过滤导航菜单：隐藏的菜单项、指向已隐藏页面的菜单项都不渲染。
 * 子菜单全部被过滤掉时，父项一并去掉，避免出现空菜单。
 */
export function visibleMenu<T extends MenuLike>(menu: T[]): T[] {
  if (!enforced) return menu;
  const result: T[] = [];
  for (const { item, key, subItems } of navKeyList(menu)) {
    if (hidden.has(key) || !isPathVisible(item.href)) continue;
    if (!item.subItems?.length) {
      result.push(item as T);
      continue;
    }
    const kept = subItems
      .filter(
        ({ item: sub, key: subKey }) =>
          !hidden.has(subKey) && isPathVisible(sub.href),
      )
      .map(({ item: sub }) => sub);
    if (kept.length) result.push({ ...item, subItems: kept } as T);
  }
  return result;
}

/** 编辑器面板用：当前配置里被隐藏的键。 */
export const hiddenKeys: string[] = [...hidden];
