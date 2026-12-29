export interface Book {
  id: string;
  title: string;
  author: string;
  notes?: string;
  isbn?: string;
  created_at: string;
  updated_at?: string;
  user_id?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  username: string;
}

export type SortMode = 'title-asc' | 'title-desc' | 'author-asc' | 'recent';
