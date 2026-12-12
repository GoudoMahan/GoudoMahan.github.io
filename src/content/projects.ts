import projects from "./projects.json";
import { isHidden } from "./visibility";
import { projectGroupKey, projectItemKey } from "./visibilityKeys";

export type Project = {
  id: string;
  type: string;
  title: string;
  summary: string;
  detail?: string;
  secondary?: { label: string; href: string };
  screens?: {
    label: string;
    src: string;
    caption: string;
    hub?: boolean;
    record?: string;
    original?: { href: string; label: string };
  }[];
  comparison?: { name: string; points: string; price: string }[];
  sections?: { title: string; text: string }[];
  photo?: { src: string; caption: string; width: number; height: number };
  link?: { href: string; label: string };
};

export type ProjectGroup = { id: string; title: string; items: Project[] };

/** 作品详情页使用的条目，带上它所属的分组。 */
export type ProjectEntry = Project & { group: ProjectGroup };

/**
 * 隐藏开关只影响页面渲染，原始数据保持不变。
 * 隐藏「作品页」整页时，列表与全部作品详情页一并隐藏。
 */
export const projectGroups: ProjectGroup[] = (
  isHidden("page:project") ? [] : (projects as ProjectGroup[])
)
  .filter((group) => !isHidden(projectGroupKey(group.id)))
  .map((group) => ({
    ...group,
    items: group.items.filter((item) => !isHidden(projectItemKey(item.id))),
  }));

/** 按分组顺序展开的作品列表，详情页与上下项导航共用这一份。 */
export const projectEntries: ProjectEntry[] = projectGroups.flatMap((group) =>
  group.items.map((item) => ({ ...item, group })),
);

export function getProjectEntry(id: string): ProjectEntry | undefined {
  return projectEntries.find((entry) => entry.id === id);
}

/** 作品详情页地址固定为 /project/<作品 id>/，与数据里的 id 一一对应。 */
export function projectHref(project: Pick<Project, "id">): string {
  return `/project/${project.id}/`;
}
