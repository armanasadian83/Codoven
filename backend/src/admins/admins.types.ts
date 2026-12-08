import type { AdminRole } from "./admins.dto";

export type Admin = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: AdminRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AdminRow = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: AdminRole;
  is_active: boolean;
  created_at: Date | string;
  updated_at: Date | string;
};
