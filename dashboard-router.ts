import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import {
  users,
  employees,
  attendance,
  leaves,
  payroll,
  jobs,
  candidates,
  applications,
  interviews,
  tasks,
  notifications,
} from "@db/schema";
import { eq, and, sql, desc, gte } from "drizzle-orm";

export const dashboardRouter = createRouter({
  summary: publicQuery.query(async () => {
    const db = getDb();

    const totalEmployees = await db
      .select({ count: sql<number>`count(*)` })
      .from(employees);
    const activeEmployees = await db
      .select({ count: sql<number>`count(*)` })
      .from(employees)
      .where(eq(employees.status, "active"));
    const totalDepartments = await db
      .select({ count: sql<number>`count(*)` })
      .from(sql`departments`);
    const openJobs = await db
      .select({ count: sql<number>`count(*)` })
      .from(jobs)
      .where(eq(jobs.status, "published"));
    const totalCandidates = await db
      .select({ count: sql<number>`count(*)` })
      .from(candidates);
    const pendingLeaves = await db
      .select({ count: sql<number>`count(*)` })
      .from(leaves)
      .where(eq(leaves.approvalStatus, "pending"));
    const pendingTasks = await db
      .select({ count: sql<number>`count(*)` })
      .from(tasks)
      .where(eq(tasks.status, "pending"));
    const unreadNotifications = await db
      .select({ count: sql<number>`count(*)` })
      .from(notifications)
      .where(eq(notifications.isRead, false));

    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    const monthlyPayroll = await db
      .select({ total: sql<string>`COALESCE(SUM(${payroll.netSalary}), 0)` })
      .from(payroll)
      .where(and(eq(payroll.month, currentMonth), eq(payroll.year, currentYear)));

    const today = now.toISOString().split("T")[0];
    const todayAttendance = await db
      .select({ count: sql<number>`count(*)` })
      .from(attendance)
      .where(
        and(
          sql`DATE(${attendance.attendanceDate}) = ${today}`,
          eq(attendance.attendanceStatus, "present")
        )
      );

    return {
      totalEmployees: Number(totalEmployees[0]?.count || 0),
      activeEmployees: Number(activeEmployees[0]?.count || 0),
      totalDepartments: Number((totalDepartments[0] as any)?.count || 0),
      openJobs: Number(openJobs[0]?.count || 0),
      totalCandidates: Number(totalCandidates[0]?.count || 0),
      pendingLeaves: Number(pendingLeaves[0]?.count || 0),
      pendingTasks: Number(pendingTasks[0]?.count || 0),
      unreadNotifications: Number(unreadNotifications[0]?.count || 0),
      monthlyPayroll: Number(monthlyPayroll[0]?.total || 0),
      todayAttendance: Number(todayAttendance[0]?.count || 0),
    };
  }),

  charts: publicQuery.query(async () => {
    const db = getDb();

    // Attendance by status for current month
    const attendanceByStatus = await db
      .select({
        status: attendance.attendanceStatus,
        count: sql<number>`count(*)`,
      })
      .from(attendance)
      .groupBy(attendance.attendanceStatus);

    // Applications by status
    const applicationsByStatus = await db
      .select({
        status: applications.status,
        count: sql<number>`count(*)`,
      })
      .from(applications)
      .groupBy(applications.status);

    // Candidates by source
    const candidatesBySource = await db
      .select({
        source: candidates.source,
        count: sql<number>`count(*)`,
      })
      .from(candidates)
      .groupBy(candidates.source);

    // Leave types distribution
    const leaveTypes = await db
      .select({
        type: leaves.leaveType,
        count: sql<number>`count(*)`,
      })
      .from(leaves)
      .groupBy(leaves.leaveType);

    return {
      attendanceByStatus,
      applicationsByStatus,
      candidatesBySource,
      leaveTypes,
    };
  }),

  recentActivity: publicQuery.query(async () => {
    const db = getDb();

    const recentApplications = await db
      .select({
        id: applications.id,
        candidateName: candidates.fullName,
        jobTitle: jobs.title,
        status: applications.status,
        appliedAt: applications.appliedAt,
      })
      .from(applications)
      .leftJoin(candidates, eq(applications.candidateId, candidates.id))
      .leftJoin(jobs, eq(applications.jobId, jobs.id))
      .orderBy(desc(applications.appliedAt))
      .limit(5);

    const upcomingInterviews = await db
      .select({
        id: interviews.id,
        candidateName: candidates.fullName,
        jobTitle: jobs.title,
        scheduledAt: interviews.scheduledAt,
        interviewType: interviews.interviewType,
      })
      .from(interviews)
      .leftJoin(applications, eq(interviews.applicationId, applications.id))
      .leftJoin(candidates, eq(applications.candidateId, candidates.id))
      .leftJoin(jobs, eq(applications.jobId, jobs.id))
      .where(eq(interviews.status, "scheduled"))
      .orderBy(interviews.scheduledAt)
      .limit(5);

    const recentTasks = await db
      .select()
      .from(tasks)
      .orderBy(desc(tasks.createdAt))
      .limit(5);

    return {
      recentApplications,
      upcomingInterviews,
      recentTasks,
    };
  }),

  upcoming: publicQuery.query(async () => {
    const db = getDb();
    const now = new Date();

    const upcomingInterviews = await db
      .select({
        id: interviews.id,
        scheduledAt: interviews.scheduledAt,
        type: interviews.interviewType,
        candidateName: candidates.fullName,
      })
      .from(interviews)
      .leftJoin(applications, eq(interviews.applicationId, applications.id))
      .leftJoin(candidates, eq(applications.candidateId, candidates.id))
      .where(
        and(
          eq(interviews.status, "scheduled"),
          gte(interviews.scheduledAt, now)
        )
      )
      .orderBy(interviews.scheduledAt)
      .limit(5);

    const upcomingLeaves = await db
      .select()
      .from(leaves)
      .where(
        and(
          eq(leaves.approvalStatus, "approved"),
          gte(leaves.startDate, now)
        )
      )
      .orderBy(leaves.startDate)
      .limit(5);

    return {
      upcomingInterviews,
      upcomingLeaves,
    };
  }),
});
