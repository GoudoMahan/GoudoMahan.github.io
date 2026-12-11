import { fileURLToPath } from "node:url";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwind from "@astrojs/tailwind";
import playformCompress from "@playform/compress";
import terser from "@rollup/plugin-terser";
import { defineConfig } from "astro/config";
import expressiveCode from "astro-expressive-code";
import icon from "astro-icon";
import rehypeExternalLinks from "rehype-external-links";
import rehypeKatex from "rehype-katex";
import remarkMath from "remark-math";

import { CODE_THEME, USER_SITE } from "./src/config.ts";
import { normalizePath } from "./src/content/visibilityKeys.ts";
import localContentEditor from "./src/integration/projectEditor.ts";
// The editor and its publishing endpoint are registered only in development.
import updateConfig from "./src/integration/updateConfig.ts";
import visibilityRoutes, {
  hiddenPagePaths,
} from "./src/integration/visibilityRoutes.ts";
import { remarkReadingTime } from "./src/plugins/remark-reading-time";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));
const hiddenPaths = hiddenPagePaths(projectRoot);

// https://astro.build/config
export default defineConfig({
  site: USER_SITE,
  output: "static",
  style: {
    scss: {
      includePaths: ["./src/styles"],
    },
  },
  integrations: [
    updateConfig(),
    localContentEditor(),
    visibilityRoutes(),
    expressiveCode({
      themes: [CODE_THEME],
      styleOverrides: {
        borderRadius: "0.75rem",
      },
    }),
    mdx(),
    icon(),
    terser({
      compress: true,
      mangle: true,
    }),
    sitemap({
      // 被隐藏的整页不进入站点地图
      filter: (page) => !hiddenPaths.has(normalizePath(new URL(page).pathname)),
    }),
    tailwind({
      configFile: "./tailwind.config.mjs",
    }),
    playformCompress(),
  ],
  markdown: {
    remarkPlugins: [remarkMath, remarkReadingTime],
    rehypePlugins: [
      rehypeKatex,
      [
        rehypeExternalLinks,
        {
          content: { type: "text", value: "↗" },
        },
      ],
    ],
  },
  vite: {
    css: {
      preprocessorOptions: {
        scss: {
          api: "modern-compiler",
        },
      },
    },
  },
});
