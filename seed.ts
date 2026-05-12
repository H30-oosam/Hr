import { getDb } from "../api/queries/connection";
import {
  users,
  departments,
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
  documents,
} from "./schema";

async function seed() {
  const db = getDb();
  console.log("Seeding database...");

  // Seed Departments
  const depts = await db
    .insert(departments)
    .values([
      { name: "الموارد البشرية", description: "إدارة الموارد البشرية والتطوير" },
      { name: "المالية", description: "الإدارة المالية والمحاسبة" },
      { name: "تكنولوجيا المعلومات", description: "تطوير الأنظمة والبنية التحتية" },
      { name: "المبيعات", description: "إدارة المبيعات والتسويق" },
      { name: "العمليات", description: "إدارة العمليات والإنتاج" },
    ])
    .$returningId();
  console.log("Departments seeded:", depts.length);

  // Seed Jobs
  const jobList = await db
    .insert(jobs)
    .values([
      {
        title: "مدير موارد بشرية",
        description:
          "قيادة فريق الموارد البشرية وتطوير استراتيجيات التوظيف والتطوير",
        departmentId: depts[0].id,
        requirements: "خبرة 5+ سنوات في إدارة الموارد البشرية",
        skillsRequired: ["إدارة فرق", "توظيف", "تطوير", "قيادة"],
        experienceLevel: "senior",
        salaryRange: "25000 - 35000 ج.م",
        location: "القاهرة",
        status: "published",
      },
      {
        title: "مطور React Senior",
        description: "تطوير تطبيقات الويب باستخدام React و TypeScript",
        departmentId: depts[2].id,
        requirements: "خبرة 4+ سنوات في React",
        skillsRequired: ["React", "TypeScript", "Node.js", "Tailwind"],
        experienceLevel: "senior",
        salaryRange: "20000 - 30000 ج.م",
        location: "القاهرة",
        status: "published",
      },
      {
        title: "محاسب مالي",
        description: "إدارة الحسابات والتقارير المالية",
        departmentId: depts[1].id,
        requirements: "بكالوريوس محاسبة + خبرة 3 سنوات",
        skillsRequired: ["محاسبة", "Excel", "تقارير مالية"],
        experienceLevel: "mid",
        salaryRange: "8000 - 12000 ج.م",
        location: "الإسكندرية",
        status: "published",
      },
      {
        title: "مندوب مبيعات",
        description: "تطوير علاقات العملاء وزيادة المبيعات",
        departmentId: depts[3].id,
        requirements: "مهارات تواصل ممتازة",
        skillsRequired: ["مبيعات", "تواصل", "تفاوض"],
        experienceLevel: "entry",
        salaryRange: "5000 - 8000 ج.م",
        location: "القاهرة",
        status: "published",
      },
      {
        title: "مهندس عمليات",
        description: "تحسين العمليات الإنتاجية وإدارة الجودة",
        departmentId: depts[4].id,
        requirements: "خبرة في إدارة العمليات",
        skillsRequired: ["تحسين العمليات", "جودة", "إدارة"],
        experienceLevel: "mid",
        salaryRange: "12000 - 18000 ج.م",
        location: "القاهرة",
        status: "draft",
      },
    ])
    .$returningId();
  console.log("Jobs seeded:", jobList.length);

  // Seed Candidates
  const cands = await db
    .insert(candidates)
    .values([
      {
        fullName: "أحمد محمد محمود",
        email: "ahmed.mohamed@email.com",
        phone: "01001234567",
        skills: ["React", "Node.js", "TypeScript"],
        experienceYears: 5,
        currentCompany: "شركة التقنية",
        currentTitle: "مطور Frontend",
        status: "interview",
      },
      {
        fullName: "سارة أحمد علي",
        email: "sara.ahmed@email.com",
        phone: "01009876543",
        skills: ["إدارة فرق", "HR", "توظيف"],
        experienceYears: 7,
        currentCompany: "شركة الاتصالات",
        currentTitle: "أخصائي موارد بشرية",
        status: "screening",
      },
      {
        fullName: "محمد عبدالله سعيد",
        email: "m.abdullah@email.com",
        phone: "01005551234",
        skills: ["محاسبة", "Excel", "تحليل مالي"],
        experienceYears: 4,
        currentCompany: "البنك الأهلي",
        currentTitle: "محاسب",
        status: "new",
      },
      {
        fullName: "فاطمة خالد إبراهيم",
        email: "fatima.khaled@email.com",
        phone: "01006667788",
        skills: ["مبيعات", "تفاوض", "CRM"],
        experienceYears: 3,
        currentCompany: "شركة المبيعات",
        currentTitle: "مندوبة مبيعات",
        status: "offer",
      },
      {
        fullName: "عمر حسن محمود",
        email: "omar.hassan@email.com",
        phone: "01007778899",
        skills: ["Python", "DevOps", "AWS"],
        experienceYears: 6,
        currentCompany: "شركة البرمجيات",
        currentTitle: "مهندس DevOps",
        status: "hired",
      },
    ])
    .$returningId();
  console.log("Candidates seeded:", cands.length);

  // Seed Applications
  const apps = await db
    .insert(applications)
    .values([
      {
        jobId: jobList[1].id,
        candidateId: cands[0].id,
        coverLetter: "أرغب في الانضمام لفريقكم...",
        matchScore: "85.50",
        status: "interview",
      },
      {
        jobId: jobList[0].id,
        candidateId: cands[1].id,
        coverLetter: "لدي خبرة واسعة في إدارة الموارد البشرية...",
        matchScore: "92.00",
        status: "screening",
      },
      {
        jobId: jobList[2].id,
        candidateId: cands[2].id,
        matchScore: "78.00",
        status: "new",
      },
      {
        jobId: jobList[3].id,
        candidateId: cands[3].id,
        matchScore: "88.50",
        status: "offer",
      },
      {
        jobId: jobList[1].id,
        candidateId: cands[4].id,
        matchScore: "95.00",
        status: "hired",
      },
    ])
    .$returningId();
  console.log("Applications seeded:", apps.length);

  // Seed Interviews
  await db.insert(interviews).values([
    {
      applicationId: apps[0].id,
      scheduledAt: new Date("2026-05-15T10:00:00"),
      durationMinutes: 60,
      interviewType: "technical",
      status: "scheduled",
    },
    {
      applicationId: apps[1].id,
      scheduledAt: new Date("2026-05-14T14:00:00"),
      durationMinutes: 45,
      interviewType: "in_person",
      status: "completed",
      feedback: "مرشحة ممتازة، خبرة واسعة",
      rating: 5,
    },
  ]);
  console.log("Interviews seeded");

  // Seed Tasks
  await db.insert(tasks).values([
    {
      title: "مراجعة طلبات الإجازة المعلقة",
      description: "مراجعة واعتماد طلبات الإجازة للأسبوع الحالي",
      status: "pending",
      priority: "high",
      dueDate: new Date("2026-05-13"),
    },
    {
      title: "تحديث سياسات التوظيف",
      description: "تحديث وثيقة سياسات التوظيف للعام 2026",
      status: "in_progress",
      priority: "medium",
      dueDate: new Date("2026-05-20"),
    },
    {
      title: "إعداد تقرير الرواتب الشهري",
      description: "حساب وإعداد رواتب شهر مايو 2026",
      status: "pending",
      priority: "urgent",
      dueDate: new Date("2026-05-25"),
    },
    {
      title: "مقابلة مرشحين جدد",
      description: "إجراء المقابلات الأولية للمرشحين المتقدمين",
      status: "in_progress",
      priority: "high",
      dueDate: new Date("2026-05-14"),
    },
  ]);
  console.log("Tasks seeded");

  console.log("Seeding complete!");
}

seed().catch(console.error);
