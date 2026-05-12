import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { tasks, employees } from "@db/schema";
import { eq, and, sql, desc } from "drizzle-orm";

export const taskRouter = createRouter({
  list: publicQuery
    .input(
      z.object({
        status: z.string().optional(),
        assignedTo: z.number().optional(),
        page: z.number().default(1),
        limit: z.number().default(10),
      })
    )
    .query(async ({ input }) => {
      const db = getDb();
      const { status, assignedTo, page, limit } = input;
      const offset = (page - 1) * limit;

      const conditions = [];
      if (status) conditions.push(eq(tasks.status, status as any));
      if (assignedTo) conditions.push(eq(tasks.assignedTo, assignedTo));

      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const items = await db
        .select({
          id: tasks.id,
          title: tasks.title,
          description: tasks.description,
          status: tasks.status,
          priority: tasks.priority,
          dueDate: tasks.dueDate,
          createdAt: tasks.createdAt,
          assignedTo: tasks.assignedTo,
          employeeCode: employees.employeeCode,
          jobTitle: employees.jobTitle,
        })
        .from(tasks)
        .leftJoin(employees, eq(tasks.assignedTo, employees.id))
        .where(where)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(tasks.createdAt));

      const countResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(tasks)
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
        description: z.string().optional(),
        assignedTo: z.number().optional(),
        priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
        dueDate: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(tasks).values({
        ...input,
        dueDate: input.dueDate ? new Date(input.dueDate) : undefined,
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
        priority: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const { id, ...data } = input;
      await db.update(tasks).set(data as any).where(eq(tasks.id, id));
      return { success: true };
    }),

  complete: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db
        .update(tasks)
        .set({ status: "completed" })
        .where(eq(tasks.id, input.id));
      return { success: true };
    }),
});
