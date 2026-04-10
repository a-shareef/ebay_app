export interface User {
  id: number;
  email: string;
}

export interface Image {
  id: number;
  userId: number;
  url: string;
  type: 'local' | 'link';
  createdAt: string;
}
export interface Category {
  id: number;
  userId: number;
  name: string;
  createdAt: string;
}