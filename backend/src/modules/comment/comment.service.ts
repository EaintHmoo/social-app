import { prisma } from "../../shared/config/prisma.js";
import { CommentWithAuthor, type CommentList, type CreateCommentData, type UpdateCommentData } from "./comment.types.js";
import { AppError } from "../../shared/errors/AppError.js";
import { visibleTo } from "./comment.policy.js";
import type { Comment } from "../../generated/prisma/client.js";
import { getVisiblePost } from "../post/post.service.js";

type PageOptions = { cursor: string | null; limit: number };

async function findVisibleComment(postId: string, commentId: string, viewerId: string): Promise<Comment | null> {
  return prisma.comment.findFirst({
    where: { id: commentId, postId, ...visibleTo(viewerId) },
  });
}

async function listCommentPage(
  postId: string,
  viewerId: string,
  parentId: string | null,
  { cursor, limit }: PageOptions,
): Promise<CommentList> {
  const baseWhere = { postId, parentId, ...visibleTo(viewerId) };

  if (cursor) {
    const cursorComment = await prisma.comment.findFirst({
      where: { ...baseWhere, id: cursor },
      select: { id: true },
    });
    if (!cursorComment) throw new AppError(400, "cursor is invalid or no longer available.");
  }

  const rows = await prisma.comment.findMany({
    where: baseWhere,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    include: CommentWithAuthor,
  });
  const hasNextPage = rows.length > limit;
  const items = hasNextPage ? rows.slice(0, limit) : rows;
  return {
    items,
    nextCursor: hasNextPage ? items[items.length - 1].id : null,
  };
}

// Top-level comments are listed only after the viewer passes the post visibility policy.
export async function listComments(postId: string, viewerId: string, options: PageOptions): Promise<CommentList> {
  await getVisiblePost(postId, viewerId);
  return listCommentPage(postId, viewerId, null, options);
}

export async function listReplies(
  postId: string,
  parentId: string,
  viewerId: string,
  options: PageOptions,
): Promise<CommentList> {
  await getVisiblePost(postId, viewerId);
  const parent = await findVisibleComment(postId, parentId, viewerId);
  if (!parent || parent.parentId !== null) throw new AppError(404, "Comment not found.");
  return listCommentPage(postId, viewerId, parentId, options);
}

export async function createComment(data: CreateCommentData) {
  await getVisiblePost(data.postId, data.authorId);
  return prisma.$transaction(async (tx) => {
    const comment = await tx.comment.create({ data, include: CommentWithAuthor });
    await tx.post.update({ where: { id: data.postId }, data: { commentCount: { increment: 1 } } });
    return comment;
  });
}

export async function createReply(data: CreateCommentData & { parentId: string }) {
  await getVisiblePost(data.postId, data.authorId);
  return prisma.$transaction(async (tx) => {
    const parent = await tx.comment.findFirst({
      where: { id: data.parentId, postId: data.postId, parentId: null, ...visibleTo(data.authorId) },
      select: { id: true },
    });
    if (!parent) throw new AppError(404, "Comment not found.");

    const comment = await tx.comment.create({ data, include: CommentWithAuthor });
    await Promise.all([
      tx.comment.update({ where: { id: parent.id }, data: { replyCount: { increment: 1 } } }),
      tx.post.update({ where: { id: data.postId }, data: { commentCount: { increment: 1 } } }),
    ]);
    return comment;
  });
}

export async function getOwnedComment(postId: string, commentId: string, userId: string): Promise<Comment> {
  await getVisiblePost(postId, userId);
  const comment = await findVisibleComment(postId, commentId, userId);
  if (!comment) throw new AppError(404, "Comment not found.");
  if (comment.authorId !== userId) throw new AppError(403, "You can only modify your own comments.");
  return comment;
}

export function updateComment(comment: Comment, { body }: UpdateCommentData) {
  return prisma.comment.update({
    where: { id: comment.id },
    data: {
      body,
      ...(body !== undefined && body !== comment.body && { editedAt: new Date() }),
    },
    include: CommentWithAuthor,
  });
}

export async function deleteComment(comment: Comment): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const where = comment.parentId === null
      ? { OR: [{ id: comment.id }, { parentId: comment.id }], deletedAt: null }
      : { id: comment.id, deletedAt: null };
    const deleted = await tx.comment.updateMany({ where, data: { deletedAt: new Date() } });
    if (deleted.count === 0) return;

    await tx.post.update({
      where: { id: comment.postId },
      data: { commentCount: { decrement: deleted.count } },
    });

    if (comment.parentId !== null) {
      await tx.comment.update({
        where: { id: comment.parentId },
        data: { replyCount: { decrement: deleted.count } },
      });
    } else {
      await tx.comment.update({
        where: { id: comment.id },
        data: { replyCount: 0 },
      });
    }
  });
}
