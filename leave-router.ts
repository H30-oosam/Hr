import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { leaves, employees } from "@db/schema";
import { eq, and, sql, desc } from "drizzle-orm";

export const leaveRouter = createRouter({
  list: publicQuery
    .input(
      z.object({
        employeeId: z.number().optional(),
        status: z.string().optional(),
        page: z.number().default(1),
        limit: z.number().default(10),
      })
    )
    .query(async ({ input }) => {
      const db = getDb();
      const { employeeId, status, page, limit } = input;
      const offset = (page - 1) * limit;

      const conditions = [];
      if (employeeId) conditions.push(eq(leaves.employeeId, employeeId));
      if (status) conditions.push(eq(leaves.approvalStatus, status as any));

      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const items = await db
        .select({
          id: leaves.id,
          employeeId: leaves.employeeId,
          leaveType: leaves.leaveType,
          startDate: leaves.startDate,
          endDate: leaves.endDate,
          totalDays: leaves.totalDays,
          reason: leaves.reason,
          approvalStatus: leaves.approvalStatus,
          approvedBy: leaves.approvedBy,
          approvedAt: leaves.approvedAt,
          createdAt: leaves.createdAt,
          employeeCode: employees.employeeCode,
          jobTitle: employees.jobTitle,
        })
        .from(leaves)
        .leftJoin(employees, eq(leaves.employeeId, employees.id))
        .where(where)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(leaves.createdAt));

      const countResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(leaves)
        .where(where);

      return {
        items,
        total: Number(countResult[0]?.count || 0),
        page,
        limit,
      };
    }),

  request: publicQuery
    .input(
      z.object({
        employeeId: z.number(),
        leaveType: z.enum(["annual", "sick", "emergency", "unpaid", "maternity", "paternity", "other"]),
        startDate: z.string(),
        endDate: z.string(),
        totalDays: z.number(),
        reason: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(leaves).values({
        ...input,
        startDate: new Date(input.startDate),
        endDate: new Date(input.endDate),
      });
      return result;
    }),

  approve: publicQuery
    .input(z.object({ id: z.number(), approved: z.boolean(), approvedBy: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db
        .update(leaves)
        .set({
          approvalStatus: input.approved ? "approved" : "rejected",
          approvedBy: input.approvedBy,
          approvedAt: new Date(),
        })
        .where(eq(leaves.id, input.id));
      return { success: true };
    }),

  dashboardStats: publicQuery.query(async () => {
    const db = getDb();
    const pending = await db
      .select({ count: sql<number>`count(*)` })
      .from(leaves)
      .where(eq(leaves.approvalStatus, "pending"));
    const approved = await db
      .select({ count: sql<number>`count(*)` })
      .from(leaves)
      .where(eq(leaves.approvalStatus, "approved"));

    return {
      pending: Number(pending[0]?.count || 0),
      approved: Number(approved[0]?.count || 0),
    };
  }),
});
