import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { notifications } from "@db/schema";
import { eq, and, sql, desc } from "drizzle-orm";

export const notificationRouter = createRouter({
  list: publicQuery
    .input(
      z.object({
        isRead: z.boolean().optional(),
        page: z.number().default(1),
        limit: z.number().default(10),
      })
    )
    .query(async ({ input }) => {
      const db = getDb();
      const { isRead, page, limit } = input;
      const offset = (page - 1) * limit;

      const conditions = [];
      if (isRead !== undefined) conditions.push(eq(notifications.isRead, isRead));

      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const items = await db
        .select()
        .from(notifications)
        .where(where)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(notifications.createdAt));

      const countResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(notifications)
        .where(where);

      return {
        items,
        total: Number(countResult[0]?.count || 0),
        page,
        limit,
      };
    }),

  create: publicQuery
    .input(
      z.object({
        userId: z.number(),
        title: z.string().min(1),
        message: z.string().min(1),
        type: z.enum(["info", "success", "warning", "error"]).default("info"),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(notifications).values(input);
      return result;
    }),

  markRead: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(eq(notifications.id, input.id));
      return { success: true };
    }),

  markAllRead: publicQuery.mutation(async () => {
    const db = getDb();
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.isRead, false));
    return { success: true };
  }),
});
