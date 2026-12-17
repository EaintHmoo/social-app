
export interface Comment {
  id: string;
  post_id: string;
  author_id: string;
  author: { id: string; username: string; display_name: string };
  parent_id: string | null;
  body: string | null;
  reply_count: number;
  edited_at: Date | null;
  created_at: Date;
}


export interface CommentListResponse {
  items: Comment[];
  next_cursor: string | null;
}
