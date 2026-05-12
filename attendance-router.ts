import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { attendance, employees } from "@db/schema";
import { eq, and, sql, desc } from "drizzle-orm";

export const attendanceRouter = createRouter({
  list: publicQuery
    .input(
      z.object({
        date: z.string().optional(),
        employeeId: z.number().optional(),
        page: z.number().default(1),
        limit: z.number().default(10),
      })
    )
    .query(async ({ input }) => {
      const db = getDb();
      const { date, employeeId, page, limit } = input;
      const offset = (page - 1) * limit;

      const conditions = [];
      if (date) {
        conditions.push(sql`DATE(${attendance.attendanceDate}) = ${date}`);
      }
      if (employeeId) {
        conditions.push(eq(attendance.employeeId, employeeId));
      }

      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const items = await db
        .select({
          id: attendance.id,
          employeeId: attendance.employeeId,
          attendanceDate: attendance.attendanceDate,
          checkIn: attendance.checkIn,
          checkOut: attendance.checkOut,
          lateMinutes: attendance.lateMinutes,
          overtimeMinutes: attendance.overtimeMinutes,
          attendanceStatus: attendance.attendanceStatus,
          notes: attendance.notes,
          employeeCode: employees.employeeCode,
          jobTitle: employees.jobTitle,
        })
        .from(attendance)
        .leftJoin(employees, eq(attendance.employeeId, employees.id))
        .where(where)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(attendance.attendanceDate));

      const countResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(attendance)
        .where(where);

      return {
        items,
        total: Number(countResult[0]?.count || 0),
        page,
        limit,
      };
    }),

  checkIn: publicQuery
    .input(z.object({ employeeId: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      const now = new Date();
      const result = await db.insert(attendance).values({
        employeeId: input.employeeId,
        attendanceDate: now,
        checkIn: now,
        attendanceStatus: "present",
      });
      return result;
    }),

  checkOut: publicQuery
    .input(z.object({ employeeId: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      const now = new Date();
      await db
        .update(attendance)
        .set({ checkOut: now })
        .where(
          and(
            eq(attendance.employeeId, input.employeeId),
            sql`DATE(${attendance.attendanceDate}) = DATE(NOW())`
          )
        );
      return { success: true };
    }),

  todaySummary: publicQuery.query(async () => {
    const db = getDb();
    const today = new Date().toISOString().split("T")[0];

    const present = await db
      .select({ count: sql<number>`count(*)` })
      .from(attendance)
      .where(
        and(
          sql`DATE(${attendance.attendanceDate}) = ${today}`,
          eq(attendance.attendanceStatus, "present")
        )
      );

    const absent = await db
      .select({ count: sql<number>`count(*)` })
      .from(attendance)
      .where(
        and(
          sql`DATE(${attendance.attendanceDate}) = ${today}`,
          eq(attendance.attendanceStatus, "absent")
        )
      );

    const late = await db
      .select({ count: sql<number>`count(*)` })
      .from(attendance)
      .where(
        and(
          sql`DATE(${attendance.attendanceDate}) = ${today}`,
          eq(attendance.attendanceStatus, "late")
        )
      );

    return {
      present: Number(present[0]?.count || 0),
      absent: Number(absent[0]?.count || 0),
      late: Number(late[0]?.count || 0),
    };
  }),
});
