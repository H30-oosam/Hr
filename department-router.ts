import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { departments, employees } from "@db/schema";
import { eq, sql } from "drizzle-orm";

export const departmentRouter = createRouter({
  list: publicQuery.query(async () => {
    const db = getDb();
    const depts = await db.select().from(departments);
    
    // Get employee count for each department
    const deptWithCounts = await Promise.all(
      depts.map(async (dept) => {
        const empCount = await db
          .select({ count: sql<number>`count(*)` })
          .from(employees)
          .where(eq(employees.departmentId, dept.id));
        return {
          ...dept,
          employeeCount: Number(empCount[0]?.count || 0),
        };
      })
    );
    
    return deptWithCounts;
  }),

  create: publicQuery
    .input(
      z.object({
        name: z.string().min(1),
        description: z.string().optional(),
        managerId: z.number().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(departments).values(input);
      return result;
    }),

  update: publicQuery
    .input(
      z.object({
        id: z.number(),
        name: z.string().optional(),
        description: z.string().optional(),
        managerId: z.number().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const { id, ...data } = input;
      await db.update(departments).set(data).where(eq(departments.id, id));
      return { success: true };
    }),

  delete: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db.delete(departments).where(eq(departments.id, input.id));
      return { success: true };
    }),
});
