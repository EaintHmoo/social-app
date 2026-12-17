import type { Comment, CommentListResponse } from "@/types/comment";
import { apiFetch } from "../../services/apiClient";


export async function commentList(
  {postId, cursor, limit = 3 }: { postId: string; cursor?: string | null; limit?: number } ,
  signal?: AbortSignal,
): Promise<CommentListResponse> {
  const query = new URLSearchParams({ limit: String(limit) });
  if (cursor) query.set("cursor", cursor);
  return apiFetch<CommentListResponse>(`/posts/${postId}/comments?${query.toString()}`, { signal });
}


export async function replyCommentList(
  { postId, cursor, limit = 3 }: { postId: string; cursor?: string | null; limit?: number },
  signal?: AbortSignal,
): Promise<CommentListResponse> {
  const query = new URLSearchParams({ limit: String(limit) });
  if (cursor) query.set("cursor", cursor);
  return apiFetch<CommentListResponse>(`/posts/${postId}/comments?${query.toString()}`, { signal });
}


export async function createComment(input: { body: string; postId: string }): Promise<Comment> {
  const response = await apiFetch<Comment>(`/posts/${input.postId}/comments`, {
    method: "POST",
    body: input,
  });
  return response;
}


export async function updateComment(input: { body: string, postId: string }, id: string): Promise<Comment> {
  const response = await apiFetch<Comment>(`/posts/${input.postId}/comments/${id}`, {
    method: "PATCH",
    body: input,
  });
  return response;
}


export async function createReplyComment(input: { body: string; postId: string; parentId: string | null }): Promise<Comment> {
  const response = await apiFetch<Comment>(`/posts/${input.postId}/comments/${input.parentId}`, {
    method: "POST",
    body: input.body,
  });
  return response;
}
