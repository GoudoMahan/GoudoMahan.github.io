import { z } from "astro/zod";

/**
 * 小说章节的 front matter 结构。
 * 后续增量更新只新增或替换 src/content/novel-chapters/<作品 id>/<章节 id>.md，
 * 作品页地址 /novel/<作品 id>/ 保持不变。
 */
export const novelChapterSchema = z.object({
  /** 作品 id，对应 src/content/novel.json 中的 works[].id */
  work: z.string(),
  /** 章节稳定 id，同时是页面地址的一部分，一经发布不再更改 */
  chapterId: z.string(),
  /** 目录排序用，越小越靠前 */
  order: z.number(),
  /** 章节编号显示文字，例如「终章 §364」 */
  label: z.string(),
  title: z.string(),
  /**
   * full：完整正文
   * excerpt：已核对的原文片段，不是完整章节
   * pending：占位，页面只显示「完整版整理中」
   */
  status: z.enum(["full", "excerpt", "pending"]).default("pending"),
  /** 正文来源说明，例如「已核对的原会话片段」 */
  source: z.string().optional(),
  /** 片段所属的完整章节规模说明，可选 */
  note: z.string().optional(),
  draft: z.boolean().default(false),
  updated: z.coerce.date().optional(),
});

export type NovelChapterData = z.infer<typeof novelChapterSchema>;
