/**
 * 就地编辑的路径标记。
 *
 * 只在本地开发服务里输出属性，生产构建返回空对象，页面上不留下任何痕迹。
 * 路径格式为 `<文档>#<字段路径>`，例如 `pages#home.bio`、`projects#1.items.0.title`。
 */

type Attrs = Record<string, string>;

/** 文本字段：点击后直接改文字。 */
export function editField(path: string, enabled: boolean): Attrs {
  return enabled ? { "data-edit": path } : {};
}

/** 链接：同时改显示文字与地址。 */
export function editLink(
  path: string,
  hrefPath: string,
  enabled: boolean,
): Attrs {
  return enabled ? { "data-edit": path, "data-edit-href": hrefPath } : {};
}

/** 列表容器：条目可增删、排序。template 决定新增条目的形态。 */
export function editList(
  path: string,
  template: string,
  enabled: boolean,
): Attrs {
  return enabled
    ? { "data-edit-list": path, "data-edit-template": template }
    : {};
}

/** 图片：点击后换图或改地址。 */
export function editImage(path: string, enabled: boolean): Attrs {
  return enabled ? { "data-edit-image": path } : {};
}

/** Markdown 正文：点击后打开正文编辑面板。 */
export function editBody(key: string, enabled: boolean): Attrs {
  return enabled ? { "data-edit-body": key } : {};
}
