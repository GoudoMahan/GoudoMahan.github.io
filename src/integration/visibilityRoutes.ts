import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import { PAGE_COMPONENTS, PAGE_UNITS } from "../content/visibilityKeys";

export const visibilityFile = "src/content/visibility.json";

/** 读取配置文件里被隐藏的键；文件缺失或格式不对时按“没有隐藏”处理。 */
export function readHiddenKeys(root: string): Set<string> {
  try {
    const data: unknown = JSON.parse(
      readFileSync(resolve(root, visibilityFile), "utf8"),
    );
    const hidden = (data as { hidden?: unknown } | null)?.hidden;
    if (!Array.isArray(hidden)) return new Set();
    return new Set(
      hidden.filter((key): key is string => typeof key === "string"),
    );
  } catch {
    return new Set();
  }
}

/** 被隐藏的整页对应的路由模式，用于构建时移除页面。 */
export function hiddenPageRoutes(root: string): Set<string> {
  const hidden = readHiddenKeys(root);
  return new Set(
    PAGE_UNITS.filter((unit) => hidden.has(unit.key)).map((unit) => unit.route),
  );
}

/** 被隐藏的整页对应的站内路径，用于过滤站点地图。 */
export function hiddenPagePaths(root: string): Set<string> {
  const hidden = readHiddenKeys(root);
  return new Set(
    PAGE_UNITS.filter((unit) => hidden.has(unit.key)).map((unit) => unit.path),
  );
}

/** 被隐藏的整页对应的源文件。 */
function hiddenPageComponents(root: string): Set<string> {
  const hidden = readHiddenKeys(root);
  return new Set(
    Object.entries(PAGE_COMPONENTS)
      .filter(([key]) => hidden.has(key))
      .map(([, component]) => component),
  );
}

const PAGE_PREFIX = "@astro-page:";
const RESOLVED_PREFIX = `\0${PAGE_PREFIX}`;

/** 从打包入口的虚拟模块 id 还原源文件路径。 */
const componentOf = (id: string) =>
  id.slice(RESOLVED_PREFIX.length).replace("@_@", ".");

/**
 * 隐藏的整页在构建时直接移除，不生成页面文件。
 * 本地预览不经过这个钩子，所以隐藏的内容在预览里仍然可见。
 *
 * 页面入口仍会出现在打包清单里，所以同时给被隐藏的页面提供一个空入口模块，
 * 否则打包阶段会因为找不到页面数据而失败。
 */
export default function visibilityRoutes(): AstroIntegration {
  let root = process.cwd();
  return {
    name: "visibility-routes",
    hooks: {
      "astro:config:setup": ({ config, addWatchFile, updateConfig }) => {
        root = fileURLToPath(config.root);
        addWatchFile(resolve(root, visibilityFile));
        const components = hiddenPageComponents(root);
        if (!components.size) return;
        updateConfig({
          vite: {
            plugins: [
              {
                name: "visibility-hidden-pages",
                enforce: "pre",
                resolveId(id) {
                  if (!id.startsWith(PAGE_PREFIX)) return null;
                  const resolved = `\0${id}`;
                  return components.has(componentOf(resolved))
                    ? resolved
                    : null;
                },
                load(id) {
                  if (!id.startsWith(RESOLVED_PREFIX)) return null;
                  if (!components.has(componentOf(id))) return null;
                  return "export const page = () => ({});";
                },
              },
            ],
          },
        });
      },
      "astro:build:setup": ({ pages, logger }) => {
        const routes = hiddenPageRoutes(root);
        if (!routes.size) return;
        for (const [key, page] of pages) {
          if (!routes.has(page.route.route)) continue;
          pages.delete(key);
          logger.info(`已隐藏页面 ${page.route.route}`);
        }
      },
    },
  };
}
