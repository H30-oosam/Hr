import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { employees, departments, users } from "@db/schema";
import { eq, like, and, sql, desc } from "drizzle-orm";

export const employeeRouter = createRouter({
  list: publicQuery
    .input(
      z.object({
        search: z.string().optional(),
        departmentId: z.number().optional(),
        status: z.string().optional(),
        page: z.number().default(1),
        limit: z.number().default(10),
      })
    )
    .query(async ({ input }) => {
      const db = getDb();
      const { search, departmentId, status, page, limit } = input;
      const offset = (page - 1) * limit;

      const conditions = [];
      if (search) {
        conditions.push(
          sql`${employees.employeeCode} LIKE ${`%${search}%`} OR ${employees.jobTitle} LIKE ${`%${search}%`}`
        );
      }
      if (departmentId) {
        conditions.push(eq(employees.departmentId, departmentId));
      }
      if (status) {
        conditions.push(eq(employees.status, status as any));
      }

      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const items = await db
        .select({
          id: employees.id,
          employeeCode: employees.employeeCode,
          jobTitle: employees.jobTitle,
          employmentType: employees.employmentType,
          basicSalary: employees.basicSalary,
          status: employees.status,
          hireDate: employees.hireDate,
          department: departments.name,
        })
        .from(employees)
        .leftJoin(departments, eq(employees.departmentId, departments.id))
        .where(where)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(employees.createdAt));

      const countResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(employees)
        .leftJoin(departments, eq(employees.departmentId, departments.id))
        .where(where);

      return {
        items,
        total: Number(countResult[0]?.count || 0),
        page,
        limit,
        totalPages: Math.ceil(Number(countResult[0]?.count || 0) / limit),
      };
    }),

  getById: publicQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();
      const result = await db
        .select()
        .from(employees)
        .where(eq(employees.id, input.id))
        .leftJoin(departments, eq(employees.departmentId, departments.id))
        .limit(1);
      return result[0] || null;
    }),

  create: publicQuery
    .input(
      z.object({
        employeeCode: z.string().min(1),
        jobTitle: z.string().min(1),
        departmentId: z.number().optional(),
        hireDate: z.string(),
        basicSalary: z.string(),
        employmentType: z
          .enum(["full_time", "part_time", "contract", "intern"])
          .default("full_time"),
        gender: z.enum(["male", "female"]).optional(),
        nationalId: z.string().optional(),
        birthDate: z.string().optional(),
        address: z.string().optional(),
        insuranceNumber: z.string().optional(),
        emergencyContact: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(employees).values({
        ...input,
        hireDate: new Date(input.hireDate),
        birthDate: input.birthDate ? new Date(input.birthDate) : undefined,
        basicSalary: input.basicSalary,
      });
      return result;
    }),

  update: publicQuery
    .input(
      z.object({
        id: z.number(),
        employeeCode: z.string().optional(),
        jobTitle: z.string().optional(),
        departmentId: z.number().optional(),
        status: z.string().optional(),
        basicSalary: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const { id, ...data } = input;
      await db.update(employees).set(data as any).where(eq(employees.id, id));
      return { success: true };
    }),

  delete: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db.delete(employees).where(eq(employees.id, input.id));
      return { success: true };
    }),

  dashboardStats: publicQuery.query(async () => {
    const db = getDb();
    const totalEmployees = await db
      .select({ count: sql<number>`count(*)` })
      .from(employees);
    const activeEmployees = await db
      .select({ count: sql<number>`count(*)` })
      .from(employees)
      .where(eq(employees.status, "active"));
    const onLeaveEmployees = await db
      .select({ count: sql<number>`count(*)` })
      .from(employees)
      .where(eq(employees.status, "on_leave"));

    return {
      total: Number(totalEmployees[0]?.count || 0),
      active: Number(activeEmployees[0]?.count || 0),
      onLeave: Number(onLeaveEmployees[0]?.count || 0),
    };
  }),
});
