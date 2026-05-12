import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { payroll, employees } from "@db/schema";
import { eq, and, sql, desc } from "drizzle-orm";

export const payrollRouter = createRouter({
  list: publicQuery
    .input(
      z.object({
        month: z.number().optional(),
        year: z.number().optional(),
        page: z.number().default(1),
        limit: z.number().default(10),
      })
    )
    .query(async ({ input }) => {
      const db = getDb();
      const { month, year, page, limit } = input;
      const offset = (page - 1) * limit;

      const conditions = [];
      if (month) conditions.push(eq(payroll.month, month));
      if (year) conditions.push(eq(payroll.year, year));

      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const items = await db
        .select({
          id: payroll.id,
          employeeId: payroll.employeeId,
          month: payroll.month,
          year: payroll.year,
          basicSalary: payroll.basicSalary,
          bonuses: payroll.bonuses,
          deductions: payroll.deductions,
          overtimePay: payroll.overtimePay,
          taxes: payroll.taxes,
          insurance: payroll.insurance,
          netSalary: payroll.netSalary,
          paymentStatus: payroll.paymentStatus,
          paidAt: payroll.paidAt,
          employeeCode: employees.employeeCode,
          jobTitle: employees.jobTitle,
        })
        .from(payroll)
        .leftJoin(employees, eq(payroll.employeeId, employees.id))
        .where(where)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(payroll.createdAt));

      const countResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(payroll)
        .where(where);

      return {
        items,
        total: Number(countResult[0]?.count || 0),
        page,
        limit,
      };
    }),

  calculate: publicQuery
    .input(
      z.object({
        employeeId: z.number(),
        month: z.number(),
        year: z.number(),
        bonuses: z.string().default("0"),
        deductions: z.string().default("0"),
        overtimePay: z.string().default("0"),
        taxes: z.string().default("0"),
        insurance: z.string().default("0"),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const emp = await db
        .select()
        .from(employees)
        .where(eq(employees.id, input.employeeId))
        .limit(1);

      if (!emp[0]) throw new Error("Employee not found");

      const basicSalary = Number(emp[0].basicSalary);
      const bonuses = Number(input.bonuses);
      const deductions = Number(input.deductions);
      const overtimePay = Number(input.overtimePay);
      const taxes = Number(input.taxes);
      const insurance = Number(input.insurance);
      const netSalary = basicSalary + bonuses - deductions + overtimePay - taxes - insurance;

      const result = await db.insert(payroll).values({
        employeeId: input.employeeId,
        month: input.month,
        year: input.year,
        basicSalary: emp[0].basicSalary,
        bonuses: String(bonuses),
        deductions: String(deductions),
        overtimePay: String(overtimePay),
        taxes: String(taxes),
        insurance: String(insurance),
        netSalary: String(netSalary),
        paymentStatus: "draft",
      });

      return { result, netSalary };
    }),

  process: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db
        .update(payroll)
        .set({ paymentStatus: "paid", paidAt: new Date() })
        .where(eq(payroll.id, input.id));
      return { success: true };
    }),

  dashboardStats: publicQuery.query(async () => {
    const db = getDb();
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    const totalPayroll = await db
      .select({ total: sql<string>`COALESCE(SUM(${payroll.netSalary}), 0)` })
      .from(payroll)
      .where(and(eq(payroll.month, currentMonth), eq(payroll.year, currentYear)));

    const pendingPayments = await db
      .select({ count: sql<number>`count(*)` })
      .from(payroll)
      .where(
        and(
          eq(payroll.month, currentMonth),
          eq(payroll.year, currentYear),
          eq(payroll.paymentStatus, "draft")
        )
      );

    return {
      totalPayroll: Number(totalPayroll[0]?.total || 0),
      pendingPayments: Number(pendingPayments[0]?.count || 0),
    };
  }),
});
