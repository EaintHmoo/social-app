import type { PostListResponse, PostResponse, PostVisibility } from "@/types/post";
import { apiFetch } from "../../services/apiClient";


export async function postList(
  { cursor, limit = 3 }: { cursor?: string | null; limit?: number } = {},
  signal?: AbortSignal,
): Promise<PostListResponse> {
  const query = new URLSearchParams({ limit: String(limit) });
  if (cursor) query.set("cursor", cursor);
  return apiFetch<PostListResponse>(`/posts?${query.toString()}`, { signal });
}

export async function createPost(input: { body: string; visibility: PostVisibility }): Promise<PostResponse> {
  const response = await apiFetch<PostResponse>("/posts", {
    method: "POST",
    body: input,
  });
  return response;
}


export async function updatePost(input: { body: string; visibility: PostVisibility }, id: string): Promise<PostResponse> {
  const response = await apiFetch<PostResponse>(`/posts/${id}`, {
    method: "PATCH",
    body: input,
  });
  return response;
}
