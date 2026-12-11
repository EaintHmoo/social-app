import { prisma } from "../../shared/config/prisma.js";
import { postWithAuthor, type CreatePostData, type FeedPage, type Post, type PostWithAuthor, type UpdatePostData } from "./post.types.js";
import { AppError } from "../../shared/errors/AppError.js";
import { isUuid } from "../../shared/errors/prisma.js";
import { visibleTo } from "./post.policy.js";

// Newest first, using the stable (createdAt, id) order for cursor pagination.
export async function listPosts(
  viewerId: string,
  { cursor, limit }: { cursor: string | null; limit: number },
): Promise<FeedPage> {
  if (cursor) {
    const cursorPost = await prisma.post.findFirst({
      where: { id: cursor, ...visibleTo(viewerId) },
      select: { id: true },
    });
    if (!cursorPost) throw new AppError(400, "cursor is invalid or no longer available.");
  }

  const rows = await prisma.post.findMany({
    where: visibleTo(viewerId),
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    include: postWithAuthor,
  });
  const hasNextPage = rows.length > limit;
  const items = hasNextPage ? rows.slice(0, limit) : rows;
  return {
    items,
    nextCursor: hasNextPage ? items[items.length - 1].id : null,
  };
}

// null for "doesn't exist" AND "exists but you can't see it" — callers turn both into the same 404.
export async function findVisiblePost(id: string, viewerId: string): Promise<PostWithAuthor | null> {
  if (!isUuid(id)) return null; // Postgres would reject a malformed uuid with a 500
  return prisma.post.findFirst({ where: { id, ...visibleTo(viewerId) }, include: postWithAuthor });
}

export async function getVisiblePost(id: string, viewerId: string): Promise<PostWithAuthor> {
  const post = await findVisiblePost(id, viewerId);
  if (!post) throw new AppError(404, "Post not found.");
  return post;
}

export function createPost(data: CreatePostData): Promise<PostWithAuthor> {
  return prisma.post.create({ data, include: postWithAuthor });
}

export function updatePost(post: Post, { body, visibility }: UpdatePostData): Promise<PostWithAuthor> {
  return prisma.post.update({
    where: { id: post.id },
    data: {
      body,
      visibility,
      // "Edited" means the text changed. Changing who can see it isn't an edit to the content.
      ...(body !== undefined && body !== post.body && { editedAt: new Date() }),
    },
    include: postWithAuthor,
  });
}

// Soft delete: the row (and its reactions/comments) stays for moderation and reports, but
// visibleTo() filters it out everywhere. Laravel: SoftDeletes.
export async function deletePost(post: Post): Promise<void> {
  await prisma.post.update({ where: { id: post.id }, data: { deletedAt: new Date() } });
}

// 404 if the viewer can't see it; 403 only when they CAN see it but it isn't theirs.
export async function getOwnedPost(id: string, userId: string): Promise<Post> {
  const post = await getVisiblePost(id, userId);
  if (post.authorId !== userId) throw new AppError(403, "You can only modify your own posts.");
  return post;
}
