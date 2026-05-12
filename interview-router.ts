import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { interviews, applications, candidates, jobs } from "@db/schema";
import { eq, and, sql, desc } from "drizzle-orm";

export const interviewRouter = createRouter({
  list: publicQuery
    .input(
      z.object({
        status: z.string().optional(),
        page: z.number().default(1),
        limit: z.number().default(10),
      })
    )
    .query(async ({ input }) => {
      const db = getDb();
      const { status, page, limit } = input;
      const offset = (page - 1) * limit;

      const where = status ? eq(interviews.status, status as any) : undefined;

      const items = await db
        .select({
          id: interviews.id,
          applicationId: interviews.applicationId,
          scheduledAt: interviews.scheduledAt,
          durationMinutes: interviews.durationMinutes,
          interviewType: interviews.interviewType,
          status: interviews.status,
          feedback: interviews.feedback,
          rating: interviews.rating,
          candidateName: candidates.fullName,
          jobTitle: jobs.title,
        })
        .from(interviews)
        .leftJoin(applications, eq(interviews.applicationId, applications.id))
        .leftJoin(candidates, eq(applications.candidateId, candidates.id))
        .leftJoin(jobs, eq(applications.jobId, jobs.id))
        .where(where)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(interviews.scheduledAt));

      const countResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(interviews)
        .where(where);

      return {
        items,
        total: Number(countResult[0]?.count || 0),
        page,
        limit,
      };
    }),

  schedule: publicQuery
    .input(
      z.object({
        applicationId: z.number(),
        scheduledAt: z.string(),
        durationMinutes: z.number().default(60),
        interviewType: z.enum(["phone", "video", "in_person", "technical", "panel"]).default("in_person"),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(interviews).values({
        ...input,
        scheduledAt: new Date(input.scheduledAt),
      });
      return result;
    }),

  complete: publicQuery
    .input(
      z.object({
        id: z.number(),
        feedback: z.string(),
        rating: z.number().min(1).max(5),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      await db
        .update(interviews)
        .set({
          status: "completed",
          feedback: input.feedback,
          rating: input.rating,
        })
        .where(eq(interviews.id, input.id));
      return { success: true };
    }),

  cancel: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db
        .update(interviews)
        .set({ status: "cancelled" })
        .where(eq(interviews.id, input.id));
      return { success: true };
    }),
});
