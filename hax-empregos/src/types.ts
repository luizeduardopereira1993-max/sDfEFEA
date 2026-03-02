import { Timestamp } from "firebase/firestore";

export type UserType = 'employer' | 'candidate';

export interface UserProfile {
  id?: string;
  name: string;
  email: string;
  password?: string;
  userType: UserType;
  role: string;
  location?: string;
  lat?: number;
  lng?: number;
  type?: string;
  salary?: string;
  desc?: string;
  exp?: string;
  link?: string;
  skill?: string;
  createdAt?: Timestamp;
}

export interface Message {
  id?: string;
  chatId: string;
  sender: string;
  text: string;
  createdAt: Timestamp;
}

export interface ChatContact {
  name: string;
  chatId: string;
}
