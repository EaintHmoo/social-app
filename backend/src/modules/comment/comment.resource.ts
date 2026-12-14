import type { PostResource, PostWithAuthor } from "./comment.types.js";

export function postResource(post: PostWithAuthor): PostResource {
  return {
    id: post.id,
    author_id: post.authorId,
    author: {
      id: post.author.id,
      username: post.author.username,
      display_name: post.author.displayName,
    },
    body: post.body,
    visibility: post.visibility,
    like_count: post.likeCount,
    comment_count: post.commentCount,
    edited_at: post.editedAt,
    created_at: post.createdAt,
    updated_at: post.updatedAt,
  };
}
