import { z } from "zod";
const body = z
  .string({ error: "body is required." })
  .trim()
  .min(1, "body is required.")
  .max(1000, "body must be at most 1,000 characters.");

export const createCommentSchema = z.object({
  body,
});

export const replyCommentSchema = z.object({
  body,
});

export const updateCommentSchema = z
  .object({
    body: body.optional(),
  })
  .refine((d) => d.body !== undefined , {
    error: "Nothing to update.",
  });
