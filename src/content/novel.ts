import novelData from "./novel.json";
import { isHidden } from "./visibility";
import { novelWorkKey } from "./visibilityKeys";

export type NovelImage = {
  src: string;
  alt: string;
  caption: string;
};

export type NovelSection = {
  heading: string;
  paragraphs: string[];
  image?: NovelImage;
  quote?: string;
};

export type NovelScale = {
  chapters: number | null;
  nodes: number | null;
  note: string;
};

export type NovelWork = {
  id: string;
  order: number;
  title: string;
  worldline: string;
  genres: string[];
  status: string;
  edition: string;
  tagline: string;
  cover: NovelImage;
  spoilerNotice: string;
  fullTextStatus: string;
  scale: NovelScale;
  synopsis: NovelSection[];
  gallery: NovelImage[];
  disclaimer: string;
};

export type NovelSeries = {
  id: string;
  title: string;
  description: string;
  stage: string;
  updated: string;
  intro: string[];
  notice: string;
  imageNote: string;
};

/** 缺失正文统一使用的标注文字，页面上不要改写。 */
export const PENDING_LABEL = "完整版整理中";

export const novelSeries = novelData.series as NovelSeries;

/**
 * 作品列表。隐藏「小说专栏」整页时，整个专栏（作品页与章节页）一并隐藏；
 * 单独隐藏某部作品时，只影响这一部。
 */
export const novelWorks: NovelWork[] = (
  novelData.works as unknown as NovelWork[]
)
  .slice()
  .sort((a, b) => a.order - b.order)
  .filter(
    (work) => !isHidden("page:novel") && !isHidden(novelWorkKey(work.id)),
  );

export function getNovelWork(id: string): NovelWork | undefined {
  return novelWorks.find((work) => work.id === id);
}

/** 作品页地址固定为 /novel/<作品 id>/，后续增量更新不改变地址。 */
export function workHref(work: Pick<NovelWork, "id">): string {
  return `/novel/${work.id}/`;
}

export function chapterHref(
  work: Pick<NovelWork, "id">,
  chapterId: string,
): string {
  return `/novel/${work.id}/${chapterId}/`;
}

export function scaleText(scale: NovelScale): string {
  if (scale.chapters && scale.nodes) {
    return `已知规模：${scale.chapters} 章 / ${scale.nodes} 个编号节点`;
  }
  return "章节规模待原文恢复后确定";
}
