import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { jobs, departments } from "@db/schema";
import { eq, and, sql, desc } from "drizzle-orm";

export const jobRouter = createRouter({
  list: publicQuery
    .input(
      z.object({
        status: z.string().optional(),
        departmentId: z.number().optional(),
        page: z.number().default(1),
        limit: z.number().default(10),
      })
    )
    .query(async ({ input }) => {
      const db = getDb();
      const { status, departmentId, page, limit } = input;
      const offset = (page - 1) * limit;

      const conditions = [];
      if (status) conditions.push(eq(jobs.status, status as any));
      if (departmentId) conditions.push(eq(jobs.departmentId, departmentId));

      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const items = await db
        .select({
          id: jobs.id,
          title: jobs.title,
          description: jobs.description,
          requirements: jobs.requirements,
          skillsRequired: jobs.skillsRequired,
          experienceLevel: jobs.experienceLevel,
          salaryRange: jobs.salaryRange,
          location: jobs.location,
          employmentType: jobs.employmentType,
          status: jobs.status,
          createdAt: jobs.createdAt,
          department: departments.name,
        })
        .from(jobs)
        .leftJoin(departments, eq(jobs.departmentId, departments.id))
        .where(where)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(jobs.createdAt));

      const countResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(jobs)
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
        title: z.string().min(1),
        description: z.string().min(1),
        departmentId: z.number().optional(),
        requirements: z.string().optional(),
        skillsRequired: z.array(z.string()).optional(),
        experienceLevel: z.enum(["entry", "mid", "senior", "lead", "executive"]).default("mid"),
        salaryRange: z.string().optional(),
        location: z.string().optional(),
        employmentType: z.enum(["full_time", "part_time", "contract", "intern"]).default("full_time"),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(jobs).values({
        ...input,
        status: "published",
      });
      return result;
    }),

  update: publicQuery
    .input(
      z.object({
        id: z.number(),
        title: z.string().optional(),
        description: z.string().optional(),
        status: z.string().optional(),
        requirements: z.string().optional(),
        salaryRange: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const { id, ...data } = input;
      await db.update(jobs).set(data as any).where(eq(jobs.id, id));
      return { success: true };
    }),

  close: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db
        .update(jobs)
        .set({ status: "closed" })
        .where(eq(jobs.id, input.id));
      return { success: true };
    }),
});
