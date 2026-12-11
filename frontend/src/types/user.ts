/** Profile model used by the temporary UI fixtures. */
export interface User {
  id: string;
  name: string;
  username: string;
  avatar: string;
  role: string;
  bio: string;
  verified?: boolean;
  online?: boolean;
  followers: number;
  following: number;
}
