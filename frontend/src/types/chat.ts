export interface Conversation {
  id: string;
  name: string;
  avatar: string;
  isGroup: boolean;
  lastMessage: string;
  lastSender?: string;
  unread: number;
  online: boolean;
  messages: ChatMessage[];
}

export interface ChatMessage {
  id: string;
  authorId: string;
  text: string;
  createdAt: string;
  mine: boolean;
  status?: 'sent' | 'delivered' | 'read';
}
