import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { applications, candidates, jobs } from "@db/schema";
import { eq, and, sql, desc } from "drizzle-orm";

export const applicationRouter = createRouter({
  list: publicQuery
    .input(
      z.object({
        jobId: z.number().optional(),
        status: z.string().optional(),
        page: z.number().default(1),
        limit: z.number().default(10),
      })
    )
    .query(async ({ input }) => {
      const db = getDb();
      const { jobId, status, page, limit } = input;
      const offset = (page - 1) * limit;

      const conditions = [];
      if (jobId) conditions.push(eq(applications.jobId, jobId));
      if (status) conditions.push(eq(applications.status, status as any));

      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const items = await db
        .select({
          id: applications.id,
          jobId: applications.jobId,
          candidateId: applications.candidateId,
          coverLetter: applications.coverLetter,
          matchScore: applications.matchScore,
          status: applications.status,
          appliedAt: applications.appliedAt,
          candidateName: candidates.fullName,
          candidateEmail: candidates.email,
          jobTitle: jobs.title,
        })
        .from(applications)
        .leftJoin(candidates, eq(applications.candidateId, candidates.id))
        .leftJoin(jobs, eq(applications.jobId, jobs.id))
        .where(where)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(applications.appliedAt));

      const countResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(applications)
        .where(where);

      return {
        items,
        total: Number(countResult[0]?.count || 0),
        page,
        limit,
      };
    }),

  apply: publicQuery
    .input(
      z.object({
        jobId: z.number(),
        candidateId: z.number(),
        coverLetter: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(applications).values({
        ...input,
        status: "new",
      });
      return result;
    }),

  updateStatus: publicQuery
    .input(
      z.object({
        id: z.number(),
        status: z.enum([
          "new",
          "screening",
          "interview",
          "assessment",
          "offer",
          "hired",
          "rejected",
        ]),
        feedback: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const { id, ...data } = input;
      await db.update(applications).set(data).where(eq(applications.id, id));
      return { success: true };
    }),

  matchScore: publicQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();
      const result = await db
        .select({ matchScore: applications.matchScore })
        .from(applications)
        .where(eq(applications.id, input.id));
      return result[0]?.matchScore || 0;
    }),
});
