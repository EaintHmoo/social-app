export interface Meeting {
  id: string;
  title: string;
  slug: string;
  hostId: string;
  scheduledAt: string;
  startsInLabel: string;
  status: 'live' | 'upcoming' | 'scheduled' | 'ended';
  participants: number;
  capacity: number;
  waitingRoom: boolean;
  recording: boolean;
  invitees: number;
  tags: string[];
}
