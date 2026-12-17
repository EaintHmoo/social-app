import type { z } from "zod";
import type { createCommentSchema, updateCommentSchema } from "./comment.validator.js";
import type { Prisma } from "../../generated/prisma/client.js";

export interface CreateCommentData {
  postId: string;
  parentId?: string | null;
  authorId: string;
  body: string;
}
export interface UpdateCommentData {
  body?: string;
}
export interface CommentResource {
  id: string;
  post_id: string;
  author_id: string;
  author: { id: string; username: string; display_name: string };
  parent_id: string | null;
  body: string | null;
  reply_count: number;
  edited_at: Date | null;
  created_at: Date;
}

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type UpdateCommentInput = z.infer<typeof updateCommentSchema>;


export interface CommentAuthor { id: string; username: string; displayName: string }
export const CommentAuthorSelect = { id: true, username: true, displayName: true } as const;
export const CommentWithAuthor = { author: { select: CommentAuthorSelect } } as const;
export type CommentWithAuthor = Prisma.CommentGetPayload<{ include: typeof CommentWithAuthor }>;
export interface CommentList { items: CommentWithAuthor[]; nextCursor: string | null }
