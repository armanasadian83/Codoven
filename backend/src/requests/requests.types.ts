import type { RequestStatus } from "./requests.dto";

export type RequestSummary = {
  id: string;
  name: string;
  phone: string;
  description: string;
  status: RequestStatus;
  internalNote: string;
  assignedAdminId: string | null;
  assignedAdmin: { id: string; name: string } | null;
  services: { id: string; title: string }[];
  createdAt: string;
  updatedAt: string;
};

export type RequestHistory = {
  id: string;
  fromStatus: RequestStatus | null;
  toStatus: RequestStatus;
  createdAt: string;
};

export type RequestDetail = RequestSummary & { history: RequestHistory[] };

export type RequestRow = {
  id: string;
  name: string;
  phone: string;
  description: string;
  status: RequestStatus;
  internal_note: string;
  assigned_admin_id: string | null;
  assigned_admin_name: string | null;
  services: { id: string; title: string }[];
  created_at: Date | string;
  updated_at: Date | string;
  submission_key?: string | null;
  submission_hash?: string | null;
};
