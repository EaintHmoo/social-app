export interface Notification {
  id: string;
  type: 'follow' | 'like' | 'comment' | 'mention' | 'meeting' | 'recording' | 'message';
  actorId: string;
  text: string;
  createdAt: string;
  read: boolean;
  href?: string;
}
