export const PostVisibility = {
  PUBLIC: 'PUBLIC',
  FOLLOWERS: 'FOLLOWERS',
  PRIVATE: 'PRIVATE'
} as const

export type PostVisibility = (typeof PostVisibility)[keyof typeof PostVisibility]

export type ReactionType = 'like' | 'love' | 'laugh' | 'sad';

export interface Comment {
  id: string;
  authorId: string;
  text: string;
  createdAt: string;
  likes: number;
}

/** UI model used by PostCard; API resources are mapped to this shape in the feed. */
export interface Post {
  id: string;
  authorId: string;
  author?: { name: string; username: string };
  text: string;
  images: string[];
  visibility: PostVisibility;
  createdAt: string;
  reactions: Record<ReactionType, number>;
  reactionByMe: ReactionType | null;
  commentCount: number;
  comments: Comment[];
  shareCount: number;
  meetingInvite?: { slug: string; title: string; startsIn: string };
}

export interface PostResponse {
  id: string;
  author_id: string;
  author: { id: string; username: string; display_name: string };
  body: string | null;
  visibility: PostVisibility;
  like_count: number;
  comment_count: number;
  edited_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PostListResponse {
  items: PostResponse[];
  next_cursor: string | null;
}
