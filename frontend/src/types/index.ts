export type Role = 'student' | 'admin';
export type Level = 'Beginner' | 'Intermediate' | 'Advanced';

export interface User {
  name: string;
  email: string;
  role: Role;
}

export interface Database {
  name: string;
  description: string;
  tables: string[];
  isSample: boolean;
  /** True once the student has their own copy. */
  isMine: boolean;
}
