import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { documents } from "@db/schema";
import { eq, sql, desc } from "drizzle-orm";

export const documentRouter = createRouter({
  list: publicQuery
    .input(
      z.object({
        employeeId: z.number().optional(),
        type: z.string().optional(),
        page: z.number().default(1),
        limit: z.number().default(10),
      })
    )
    .query(async ({ input }) => {
      const db = getDb();
      const { employeeId, type, page, limit } = input;
      const offset = (page - 1) * limit;

      const conditions = [];
      if (employeeId) conditions.push(eq(documents.employeeId, employeeId));
      if (type) conditions.push(eq(documents.documentType, type as any));

      const where = conditions.length > 0 ? sql.join(conditions, sql` AND `) : undefined;

      const items = await db
        .select()
        .from(documents)
        .where(where)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(documents.createdAt));

      const countResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(documents)
        .where(where);

      return {
        items,
        total: Number(countResult[0]?.count || 0),
        page,
        limit,
      };
    }),

  upload: publicQuery
    .input(
      z.object({
        employeeId: z.number().optional(),
        fileName: z.string().min(1),
        fileUrl: z.string().min(1),
        documentType: z.enum(["contract", "id", "certificate", "resume", "other"]).default("other"),
        uploadedBy: z.number().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(documents).values(input);
      return result;
    }),

  delete: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db.delete(documents).where(eq(documents.id, input.id));
      return { success: true };
    }),
});
