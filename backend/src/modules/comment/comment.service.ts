import { prisma } from "../../shared/config/prisma.js";
import { CommentWithAuthor, type CreateCommentData, type FeedPage, type Comment, type CommentWithAuthor, type UpdateCommentData } from "./comment.types.js";
import { AppError } from "../../shared/errors/AppError.js";
import { isUuid } from "../../shared/errors/prisma.js";
import { visibleTo } from "./comment.policy.js";

// Newest first, using the stable (createdAt, id) order for cursor pagination.
export async function listComments(
  viewerId: string,
  { cursor, limit }: { cursor: string | null; limit: number },
): Promise<FeedPage> {
  if (cursor) {
    const cursorComment = await prisma.comment.findFirst({
      where: { id: cursor, ...visibleTo(viewerId) },
      select: { id: true },
    });
    if (!cursorComment) throw new AppError(400, "cursor is invalid or no longer available.");
  }

  const rows = await prisma.comment.findMany({
    where: visibleTo(viewerId),
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    include: CommentWithAuthor,
  });
  const hasNextPage = rows.length > limit;
  const items = hasNextPage ? rows.slice(0, limit) : rows;
  return {
    items,
    nextCursor: hasNextPage ? items[items.length - 1].id : null,
  };
}

// null for "doesn't exist" AND "exists but you can't see it" — callers turn both into the same 404.
export async function findVisibleComment(id: string, viewerId: string): Promise<CommentWithAuthor | null> {
  if (!isUuid(id)) return null; // Commentgres would reject a malformed uuid with a 500
  return prisma.comment.findFirst({ where: { id, ...visibleTo(viewerId) }, include: CommentWithAuthor });
}

export async function getVisibleComment(id: string, viewerId: string): Promise<CommentWithAuthor> {
  const Comment = await findVisibleComment(id, viewerId);
  if (!Comment) throw new AppError(404, "Comment not found.");
  return Comment;
}

export function createComment(data: CreateCommentData): Promise<CommentWithAuthor> {
  return prisma.comment.create({ data, include: CommentWithAuthor });
}

export function updateComment(Comment: Comment, { body, visibility }: UpdateCommentData): Promise<CommentWithAuthor> {
  return prisma.comment.update({
    where: { id: Comment.id },
    data: {
      body,
      visibility,
      // "Edited" means the text changed. Changing who can see it isn't an edit to the content.
      ...(body !== undefined && body !== Comment.body && { editedAt: new Date() }),
    },
    include: CommentWithAuthor,
  });
}

// Soft delete: the row (and its reactions/comments) stays for moderation and reports, but
// visibleTo() filters it out everywhere. Laravel: SoftDeletes.
export async function deleteComment(Comment: Comment): Promise<void> {
  await prisma.comment.update({ where: { id: Comment.id }, data: { deletedAt: new Date() } });
}

// 404 if the viewer can't see it; 403 only when they CAN see it but it isn't theirs.
export async function getOwnedComment(id: string, userId: string): Promise<Comment> {
  const Comment = await getVisibleComment(id, userId);
  if (Comment.authorId !== userId) throw new AppError(403, "You can only modify your own Comments.");
  return Comment;
}
