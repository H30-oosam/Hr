import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { candidates } from "@db/schema";
import { eq, sql, desc } from "drizzle-orm";

export const candidateRouter = createRouter({
  list: publicQuery
    .input(
      z.object({
        status: z.string().optional(),
        search: z.string().optional(),
        page: z.number().default(1),
        limit: z.number().default(10),
      })
    )
    .query(async ({ input }) => {
      const db = getDb();
      const { status, search, page, limit } = input;
      const offset = (page - 1) * limit;

      const conditions = [];
      if (status) conditions.push(eq(candidates.status, status as any));
      if (search) {
        conditions.push(
          sql`${candidates.fullName} LIKE ${`%${search}%`} OR ${candidates.email} LIKE ${`%${search}%`}`
        );
      }

      const where = conditions.length > 0 ? sql.join(conditions, sql` AND `) : undefined;

      const items = await db
        .select()
        .from(candidates)
        .where(where)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(candidates.createdAt));

      const countResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(candidates)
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
        fullName: z.string().min(1),
        email: z.string().email(),
        phone: z.string().optional(),
        skills: z.array(z.string()).optional(),
        experienceYears: z.number().optional(),
        currentCompany: z.string().optional(),
        currentTitle: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(candidates).values(input);
      return result;
    }),

  update: publicQuery
    .input(
      z.object({
        id: z.number(),
        fullName: z.string().optional(),
        email: z.string().optional(),
        status: z.string().optional(),
        skills: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const { id, ...data } = input;
      await db.update(candidates).set(data as any).where(eq(candidates.id, id));
      return { success: true };
    }),

  delete: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db.delete(candidates).where(eq(candidates.id, input.id));
      return { success: true };
    }),
});
