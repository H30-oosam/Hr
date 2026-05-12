import { authRouter } from "./auth-router";
import { employeeRouter } from "./employee-router";
import { departmentRouter } from "./department-router";
import { attendanceRouter } from "./attendance-router";
import { leaveRouter } from "./leave-router";
import { payrollRouter } from "./payroll-router";
import { jobRouter } from "./job-router";
import { candidateRouter } from "./candidate-router";
import { applicationRouter } from "./application-router";
import { interviewRouter } from "./interview-router";
import { taskRouter } from "./task-router";
import { notificationRouter } from "./notification-router";
import { documentRouter } from "./document-router";
import { dashboardRouter } from "./dashboard-router";
import { createRouter, publicQuery } from "./middleware";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  auth: authRouter,
  employee: employeeRouter,
  department: departmentRouter,
  attendance: attendanceRouter,
  leave: leaveRouter,
  payroll: payrollRouter,
  job: jobRouter,
  candidate: candidateRouter,
  application: applicationRouter,
  interview: interviewRouter,
  task: taskRouter,
  notification: notificationRouter,
  document: documentRouter,
  dashboard: dashboardRouter,
});

export type AppRouter = typeof appRouter;
