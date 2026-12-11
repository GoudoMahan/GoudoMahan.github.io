import { defineCollection } from "astro:content";
import { blogSchema } from "./blogSchema";
import { novelChapterSchema } from "./novelSchema";

const blog = defineCollection({
  type: "content",
  schema: blogSchema,
});

// 集合名必须与目录名 src/content/novel-chapters 完全一致。
const novelChapters = defineCollection({
  type: "content",
  schema: novelChapterSchema,
});

export const collections = { blog, "novel-chapters": novelChapters };
