export interface AuthContext {
  userId: string;
  roles: string[];
  accountStatus: 'ACTIVE' | 'UNPROVISIONED';
  email?: string | null;
}
