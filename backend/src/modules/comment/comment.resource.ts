import type { CommentResource, CommentWithAuthor } from "./comment.types.js";

export function commentResource(comment: CommentWithAuthor): CommentResource {
  return {
    id: comment.id,
    author_id: comment.authorId,
    author: {
      id: comment.author.id,
      username: comment.author.username,
      display_name: comment.author.displayName,
    },
    post_id: comment.postId,
    parent_id: comment.parentId,
    body: comment.body,
    reply_count: comment.replyCount,
    edited_at: comment.editedAt,
    created_at: comment.createdAt,    
  };
}
