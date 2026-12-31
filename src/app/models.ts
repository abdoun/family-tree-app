export type Role = 'super' | 'editor' | 'reader';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  is_active: boolean;
  family_id: number | null;
  family?: Family | null;
  created_at?: string;
  updated_at?: string;
}

export interface Family {
  id: number;
  name: string;
  description: string | null;
  owner_id: number;
  is_public?: boolean;
  owner?: User | null;
  persons_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Person {
  id: number;
  family_id: number;
  parent_id: number | null;
  name: string;
  gender: 'm' | 'f';
  status: boolean;
  born_date: string | null;
  died_date: string | null;
  spouse_name: string | null;
  notes: string | null;
  created_by: number;
  parent?: Person | null;
  children?: Person[];
  creator?: User | null;
  created_at?: string;
  updated_at?: string;
}

export interface Paginated<T> {
  data: T[];
  total?: number;
}

export interface ApiResponse<T> {
  data: T[];
}
