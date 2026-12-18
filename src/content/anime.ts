import { z } from "astro/zod";
import snapshot from "./anime-public.json";

export const statuses = ["在看", "已完结", "想看", "弃番"] as const;
const label = z.string().trim().min(1).max(150);
const count = z.number().int().nonnegative().safe();
const entry = z
  .object({
    title: label,
    season: label.optional(),
    series: label.optional(),
    status: z.enum(statuses),
    watched: count.optional(),
    total: count.min(1).optional(),
    rating: z.number().min(1).max(10).optional(),
    review: z.string().trim().min(1).max(5000).optional(),
    finished: z.string().date().optional(),
    cover: z
      .string()
      .regex(/^\/anime\/[a-zA-Z0-9_-]+\.(webp|jpe?g|png|avif)$/)
      .optional(),
    url: z
      .string()
      .regex(
        /^https:\/\/www\.bilibili\.com\/(bangumi\/play\/(ss|ep)\d+|video\/BV[a-zA-Z0-9]+)\/?$/,
      )
      .optional(),
  })
  .strict()
  .refine(
    (row) => row.total === undefined || (row.watched ?? 0) <= row.total,
    "观看进度超过总集数",
  );
export type Anime = z.infer<typeof entry>;

// 按最近观看顺序提供，不需要公开观看流水或时间戳。
const schema = z
  .object({ version: z.literal(1), entries: z.array(entry) })
  .strict();
export const demo = import.meta.env.DEV && snapshot.entries.length === 0;
export const { entries } = schema.parse(
  demo
    ? {
        version: 1,
        entries: [
          {
            title: "海风放送部",
            season: "第二季",
            series: "海风放送部",
            status: "在看",
            watched: 8,
            total: 12,
            review: "喜欢片尾那段没有对白的海边散步。",
          },
          { title: "黄昏列车", status: "在看", watched: 5, total: 13 },
          { title: "第七颗行星", status: "在看", watched: 16 },
          { title: "夏日弦乐社", status: "在看", watched: 2, total: 10 },
          {
            title: "海风放送部",
            season: "第一季",
            series: "海风放送部",
            status: "已完结",
            watched: 12,
            total: 12,
            rating: 9,
            finished: "2026-05-12",
            review: "从第一次试音到最后一场直播，最难忘的还是第一次开口。",
          },
          {
            title: "雨停之前",
            status: "已完结",
            watched: 6,
            total: 6,
            rating: 8,
          },
          { title: "山间邮局", status: "想看" },
          { title: "零点飞行", status: "弃番", watched: 3, total: 12 },
        ],
      }
    : snapshot,
);
