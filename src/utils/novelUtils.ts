import { type CollectionEntry, getCollection } from "astro:content";
import { PENDING_LABEL } from "@/content/novel";
import { isHidden } from "@/content/visibility";
import { novelChapterKey, novelWorkKey } from "@/content/visibilityKeys";

export type NovelChapter = CollectionEntry<"novel-chapters">;

export type ChapterStatus = "full" | "excerpt" | "pending";

/** 章节状态在页面上的统一显示文字。缺失正文一律显示「完整版整理中」。 */
export function statusLabel(status: ChapterStatus): string {
  if (status === "full") return "完整正文";
  if (status === "excerpt") return "已核对片段";
  return PENDING_LABEL;
}

export function statusBadgeClass(status: ChapterStatus): string {
  if (status === "full") return "badge-success";
  if (status === "excerpt") return "badge-info";
  return "badge-ghost";
}

/**
 * 读取章节。生产构建会过滤掉 draft 章节，
 * 预览环境保留，便于在本地检查尚未公开的内容。
 * 被显示开关隐藏的作品与章节同样只在构建时过滤。
 */
export async function getChapters(workId?: string): Promise<NovelChapter[]> {
  const all = await getCollection("novel-chapters");
  const visible = (
    import.meta.env.PROD ? all.filter((chapter) => !chapter.data.draft) : all
  )
    .filter(
      (chapter) =>
        !isHidden("page:novel") && !isHidden(novelWorkKey(chapter.data.work)),
    )
    .filter(
      (chapter) =>
        !isHidden(novelChapterKey(chapter.data.work, chapter.data.chapterId)),
    );
  const scoped = workId
    ? visible.filter((chapter) => chapter.data.work === workId)
    : visible;
  return scoped.slice().sort((a, b) => a.data.order - b.data.order);
}
