import type { Request, Response } from "express";
import * as commentService from "./comment.service.js";
import { commentResource } from "./comment.resource.js";
import type { CreateCommentInput, UpdateCommentInput } from "./comment.types.js";
import { authUser } from "../auth/auth.request.js";
import { AppError } from "../../shared/errors/AppError.js";
import { isUuid } from "../../shared/errors/prisma.js";

type PostParams = { postId: string };
type CommentParams = { postId: string; id: string };

function getLimit(raw: unknown, maximum: number): number {
  const limit = raw === undefined ? 3 : Number(raw);
  if (!Number.isInteger(limit) || limit < 1 || limit > maximum) {
    throw new AppError(400, `limit must be an integer between 1 and ${maximum}.`);
  }
  return limit;
}

function getCursor(raw: unknown): string | null {
  if (raw === undefined) return null;
  const cursor = String(raw);
  if (!isUuid(cursor)) throw new AppError(400, "cursor must be a valid comment id.");
  return cursor;
}

function assertUuid(value: string, label: string): void {
  if (!isUuid(value)) throw new AppError(400, `${label} must be a valid UUID.`);
}

function sendPage(res: Response, page: Awaited<ReturnType<typeof commentService.listComments>>) {
  res.json({
    items: page.items.map(commentResource),
    next_cursor: page.nextCursor,
  });
}

// GET /posts/:postId/comments
export async function index(req: Request<PostParams>, res: Response) {
  assertUuid(req.params.postId, "postId");
  const page = await commentService.listComments(
    req.params.postId,
    authUser(req).id,
    { cursor: getCursor(req.query.cursor), limit: getLimit(req.query.limit, 50) },
  );
  sendPage(res, page);
}

// GET /posts/:postId/comments/:id/reply
export async function replyComments(req: Request<CommentParams>, res: Response) {
  assertUuid(req.params.postId, "postId");
  assertUuid(req.params.id, "comment id");
  const page = await commentService.listReplies(
    req.params.postId,
    req.params.id,
    authUser(req).id,
    { cursor: getCursor(req.query.cursor), limit: getLimit(req.query.limit, 50) },
  );
  sendPage(res, page);
}

// POST /posts/:postId/comments
export async function store(req: Request<PostParams, unknown, CreateCommentInput>, res: Response) {
  assertUuid(req.params.postId, "postId");
  const comment = await commentService.createComment({
    postId: req.params.postId,
    authorId: authUser(req).id,
    body: req.body.body,
  });
  res.status(201).json(commentResource(comment));
}

// POST /posts/:postId/comments/:id/reply
export async function storeReply(req: Request<CommentParams, unknown, CreateCommentInput>, res: Response) {
  assertUuid(req.params.postId, "postId");
  assertUuid(req.params.id, "comment id");
  const comment = await commentService.createReply({
    postId: req.params.postId,
    parentId: req.params.id,
    authorId: authUser(req).id,
    body: req.body.body,
  });
  res.status(201).json(commentResource(comment));
}

// PATCH /posts/:postId/comments/:id
export async function update(req: Request<CommentParams, unknown, UpdateCommentInput>, res: Response) {
  assertUuid(req.params.postId, "postId");
  assertUuid(req.params.id, "comment id");
  const comment = await commentService.getOwnedComment(req.params.postId, req.params.id, authUser(req).id);
  const updated = await commentService.updateComment(comment, req.body);
  res.json(commentResource(updated));
}

// DELETE /posts/:postId/comments/:id
export async function destroy(req: Request<CommentParams>, res: Response) {
  assertUuid(req.params.postId, "postId");
  assertUuid(req.params.id, "comment id");
  const comment = await commentService.getOwnedComment(req.params.postId, req.params.id, authUser(req).id);
  await commentService.deleteComment(comment);
  res.status(204).send();
}
