import {
  mysqlTable,
  mysqlEnum,
  serial,
  varchar,
  text,
  timestamp,
  int,
  bigint,
  date,
  decimal,
  json,
  boolean,
  uniqueIndex,
} from "drizzle-orm/mysql-core";

// ─── Users (Auth + HR System) ──────────────────────────────
export const users = mysqlTable("users", {
  id: serial("id").primaryKey(),
  unionId: varchar("unionId", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 20 }),
  avatar: text("avatar"),
  role: mysqlEnum("role", [
    "super_admin",
    "hr_manager",
    "recruiter",
    "manager",
    "employee",
    "accountant",
  ])
    .default("employee")
    .notNull(),
  status: mysqlEnum("status", ["active", "inactive", "suspended"])
    .default("active")
    .notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
  lastSignInAt: timestamp("lastSignInAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Departments ───────────────────────────────────────────
export const departments = mysqlTable("departments", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  description: text("description"),
  managerId: bigint("managerId", { mode: "number", unsigned: true }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Department = typeof departments.$inferSelect;

// ─── Employees ─────────────────────────────────────────────
export const employees = mysqlTable("employees", {
  id: serial("id").primaryKey(),
  userId: bigint("userId", { mode: "number", unsigned: true }),
  employeeCode: varchar("employeeCode", { length: 50 }).notNull().unique(),
  nationalId: varchar("nationalId", { length: 20 }).unique(),
  gender: mysqlEnum("gender", ["male", "female"]),
  birthDate: date("birthDate"),
  address: text("address"),
  hireDate: date("hireDate").notNull(),
  departmentId: bigint("departmentId", { mode: "number", unsigned: true }),
  jobTitle: varchar("jobTitle", { length: 100 }).notNull(),
  employmentType: mysqlEnum("employmentType", [
    "full_time",
    "part_time",
    "contract",
    "intern",
  ]).default("full_time"),
  basicSalary: decimal("basicSalary", { precision: 12, scale: 2 }).notNull(),
  insuranceNumber: varchar("insuranceNumber", { length: 50 }),
  annualLeaveBalance: int("annualLeaveBalance").default(21),
  monthlyLeaveBalance: decimal("monthlyLeaveBalance", {
    precision: 5,
    scale: 2,
  }).default("1.75"),
  emergencyContact: varchar("emergencyContact", { length: 100 }),
  status: mysqlEnum("status", [
    "active",
    "on_leave",
    "terminated",
    "suspended",
  ]).default("active"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type Employee = typeof employees.$inferSelect;

// ─── Attendance ────────────────────────────────────────────
export const attendance = mysqlTable(
  "attendance",
  {
    id: serial("id").primaryKey(),
    employeeId: bigint("employeeId", {
      mode: "number",
      unsigned: true,
    }).notNull(),
    attendanceDate: date("attendanceDate").notNull(),
    checkIn: timestamp("checkIn"),
    checkOut: timestamp("checkOut"),
    lateMinutes: int("lateMinutes").default(0),
    overtimeMinutes: int("overtimeMinutes").default(0),
    attendanceStatus: mysqlEnum("attendanceStatus", [
      "present",
      "absent",
      "late",
      "early_departure",
      "on_leave",
      "holiday",
    ]).default("present"),
    notes: text("notes"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("attendance_employee_date_idx").on(
      table.employeeId,
      table.attendanceDate
    ),
  ]
);

export type Attendance = typeof attendance.$inferSelect;

// ─── Leaves ────────────────────────────────────────────────
export const leaves = mysqlTable("leaves", {
  id: serial("id").primaryKey(),
  employeeId: bigint("employeeId", { mode: "number", unsigned: true }).notNull(),
  leaveType: mysqlEnum("leaveType", [
    "annual",
    "sick",
    "emergency",
    "unpaid",
    "maternity",
    "paternity",
    "other",
  ]).notNull(),
  startDate: date("startDate").notNull(),
  endDate: date("endDate").notNull(),
  totalDays: int("totalDays").notNull(),
  reason: text("reason"),
  approvalStatus: mysqlEnum("approvalStatus", [
    "pending",
    "approved",
    "rejected",
    "cancelled",
  ]).default("pending"),
  approvedBy: bigint("approvedBy", { mode: "number", unsigned: true }),
  approvedAt: timestamp("approvedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Leave = typeof leaves.$inferSelect;

// ─── Payroll ───────────────────────────────────────────────
export const payroll = mysqlTable(
  "payroll",
  {
    id: serial("id").primaryKey(),
    employeeId: bigint("employeeId", {
      mode: "number",
      unsigned: true,
    }).notNull(),
    month: int("month").notNull(),
    year: int("year").notNull(),
    basicSalary: decimal("basicSalary", { precision: 12, scale: 2 }).notNull(),
    bonuses: decimal("bonuses", { precision: 12, scale: 2 }).default("0"),
    deductions: decimal("deductions", { precision: 12, scale: 2 }).default("0"),
    overtimePay: decimal("overtimePay", { precision: 12, scale: 2 }).default("0"),
    taxes: decimal("taxes", { precision: 12, scale: 2 }).default("0"),
    insurance: decimal("insurance", { precision: 12, scale: 2 }).default("0"),
    netSalary: decimal("netSalary", { precision: 12, scale: 2 }).notNull(),
    paymentStatus: mysqlEnum("paymentStatus", [
      "draft",
      "processed",
      "paid",
    ]).default("draft"),
    paidAt: timestamp("paidAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("payroll_employee_month_year_idx").on(
      table.employeeId,
      table.month,
      table.year
    ),
  ]
);

export type Payroll = typeof payroll.$inferSelect;

// ─── Jobs (ATS) ────────────────────────────────────────────
export const jobs = mysqlTable("jobs", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description").notNull(),
  departmentId: bigint("departmentId", { mode: "number", unsigned: true }),
  requirements: text("requirements"),
  skillsRequired: json("skillsRequired").$type<string[]>(),
  experienceLevel: mysqlEnum("experienceLevel", [
    "entry",
    "mid",
    "senior",
    "lead",
    "executive",
  ]).default("mid"),
  salaryRange: varchar("salaryRange", { length: 100 }),
  location: varchar("location", { length: 100 }),
  employmentType: mysqlEnum("employmentType", [
    "full_time",
    "part_time",
    "contract",
    "intern",
  ]).default("full_time"),
  status: mysqlEnum("status", [
    "draft",
    "published",
    "closed",
    "archived",
  ]).default("draft"),
  postedBy: bigint("postedBy", { mode: "number", unsigned: true }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type Job = typeof jobs.$inferSelect;

// ─── Candidates ────────────────────────────────────────────
export const candidates = mysqlTable("candidates", {
  id: serial("id").primaryKey(),
  fullName: varchar("fullName", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 20 }),
  resumeUrl: varchar("resumeUrl", { length: 500 }),
  skills: json("skills").$type<string[]>(),
  experienceYears: int("experienceYears"),
  currentCompany: varchar("currentCompany", { length: 100 }),
  currentTitle: varchar("currentTitle", { length: 100 }),
  source: mysqlEnum("source", [
    "website",
    "referral",
    "linkedin",
    "job_board",
    "agency",
    "other",
  ]).default("website"),
  status: mysqlEnum("status", [
    "new",
    "screening",
    "interview",
    "offer",
    "hired",
    "rejected",
    "archived",
  ]).default("new"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type Candidate = typeof candidates.$inferSelect;

// ─── Applications ──────────────────────────────────────────
export const applications = mysqlTable(
  "applications",
  {
    id: serial("id").primaryKey(),
    jobId: bigint("jobId", { mode: "number", unsigned: true }).notNull(),
    candidateId: bigint("candidateId", {
      mode: "number",
      unsigned: true,
    }).notNull(),
    coverLetter: text("coverLetter"),
    matchScore: decimal("matchScore", { precision: 5, scale: 2 }),
    status: mysqlEnum("status", [
      "new",
      "screening",
      "interview",
      "assessment",
      "offer",
      "hired",
      "rejected",
    ]).default("new"),
    appliedAt: timestamp("appliedAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("application_job_candidate_idx").on(
      table.jobId,
      table.candidateId
    ),
  ]
);

export type Application = typeof applications.$inferSelect;

// ─── Interviews ────────────────────────────────────────────
export const interviews = mysqlTable("interviews", {
  id: serial("id").primaryKey(),
  applicationId: bigint("applicationId", {
    mode: "number",
    unsigned: true,
  }).notNull(),
  interviewerId: bigint("interviewerId", { mode: "number", unsigned: true }),
  scheduledAt: timestamp("scheduledAt").notNull(),
  durationMinutes: int("durationMinutes").default(60),
  interviewType: mysqlEnum("interviewType", [
    "phone",
    "video",
    "in_person",
    "technical",
    "panel",
  ]).default("in_person"),
  status: mysqlEnum("status", [
    "scheduled",
    "completed",
    "cancelled",
    "no_show",
  ]).default("scheduled"),
  feedback: text("feedback"),
  rating: int("rating"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Interview = typeof interviews.$inferSelect;

// ─── Tasks ─────────────────────────────────────────────────
export const tasks = mysqlTable("tasks", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description"),
  assignedTo: bigint("assignedTo", { mode: "number", unsigned: true }),
  assignedBy: bigint("assignedBy", { mode: "number", unsigned: true }),
  status: mysqlEnum("status", [
    "pending",
    "in_progress",
    "completed",
    "cancelled",
  ]).default("pending"),
  priority: mysqlEnum("priority", ["low", "medium", "high", "urgent"]).default(
    "medium"
  ),
  dueDate: date("dueDate"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type Task = typeof tasks.$inferSelect;

// ─── Notifications ─────────────────────────────────────────
export const notifications = mysqlTable("notifications", {
  id: serial("id").primaryKey(),
  userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  message: text("message").notNull(),
  type: mysqlEnum("type", ["info", "success", "warning", "error"]).default(
    "info"
  ),
  isRead: boolean("isRead").default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;

// ─── Documents ─────────────────────────────────────────────
export const documents = mysqlTable("documents", {
  id: serial("id").primaryKey(),
  employeeId: bigint("employeeId", { mode: "number", unsigned: true }),
  fileName: varchar("fileName", { length: 255 }).notNull(),
  fileUrl: varchar("fileUrl", { length: 500 }).notNull(),
  documentType: mysqlEnum("documentType", [
    "contract",
    "id",
    "certificate",
    "resume",
    "other",
  ]).default("other"),
  uploadedBy: bigint("uploadedBy", { mode: "number", unsigned: true }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Document = typeof documents.$inferSelect;
