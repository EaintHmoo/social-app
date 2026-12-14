import type { Request, Response } from "express";
import * as postService from "./comment.service.js";
import { postResource } from "./comment.resource.js";
import type { CreatePostInput, UpdatePostInput } from "./comment.types.js";
import { authUser } from "../auth/auth.request.js";
import { AppError } from "../../shared/errors/AppError.js";
import { isUuid } from "../../shared/errors/prisma.js";

type IdParams = { id: string };

// GET /posts
export async function index(req: Request, res: Response) {
  const limitValue = req.query.limit === undefined ? 3 : Number(req.query.limit);
  if (!Number.isInteger(limitValue) || limitValue < 1 || limitValue > 50) {
    throw new AppError(400, "limit must be an integer between 1 and 50.");
  }
  const cursor = req.query.cursor === undefined ? null : String(req.query.cursor);
  if (cursor !== null && !isUuid(cursor)) throw new AppError(400, "cursor must be a valid post id.");

  const page = await postService.listPosts(authUser(req).id, { cursor, limit: limitValue });
  res.json({ items: page.items.map((post) => postResource(post)), next_cursor: page.nextCursor });
}

// GET /posts/:id
export async function show(req: Request<IdParams>, res: Response) {
  const post = await postService.getVisiblePost(req.params.id, authUser(req).id);
  res.json(postResource(post));
}

// POST /posts
export async function store(req: Request<{}, unknown, CreatePostInput>, res: Response) {
  const post = await postService.createPost({ ...req.body, authorId: authUser(req).id });
  res.status(201).json(postResource(post));
}

// PATCH /posts/:id
export async function update(req: Request<IdParams, unknown, UpdatePostInput>, res: Response) {
  const post = await postService.getOwnedPost(req.params.id, authUser(req).id);
  const updated = await postService.updatePost(post, req.body);
  res.json(postResource(updated));
}

// DELETE /posts/:id — Laravel: destroy(); `delete` is a reserved word in JS
export async function destroy(req: Request<IdParams>, res: Response) {
  const post = await postService.getOwnedPost(req.params.id, authUser(req).id);
  await postService.deletePost(post);
  res.status(204).send();
}
