export type RequestStatus = "new" | "in_progress" | "completed" | "archived";
export type AdminRole = "manager" | "admin";

export type AdminRecord = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: AdminRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ServiceRecord = { id: string; title: string };

export type RequestSummary = {
  id: string;
  name: string;
  phone: string;
  description: string;
  status: RequestStatus;
  internalNote: string;
  assignedAdminId: string | null;
  assignedAdmin: { id: string; name: string } | null;
  services: ServiceRecord[];
  createdAt: string;
  updatedAt: string;
};

export type RequestDetail = RequestSummary & {
  history: {
    id: string;
    fromStatus: RequestStatus | null;
    toStatus: RequestStatus;
    createdAt: string;
  }[];
};

export type RequestsResponse = {
  items: RequestSummary[];
  total: number;
  page: number;
  pageSize: number;
};

export type DashboardResponse = {
  totalRequests: number;
  newRequests: number;
  inProgressRequests: number;
  completedRequests: number;
  archivedRequests: number;
  totalAdmins: number;
  activeAdmins: number;
  serviceBreakdown: { serviceId: string; title: string; count: number }[];
  recentRequests: RequestSummary[];
};

export type AdminsResponse = { items: AdminRecord[]; total: number };

export type AdminSession = { admin: AdminRecord; csrfToken: string };
export type AssigneeRecord = { id: string; name: string; isActive: boolean };
export type AssigneesResponse = { items: AssigneeRecord[] };

export const requestStatuses: { value: RequestStatus; label: string }[] = [
  { value: "new", label: "جدید" },
  { value: "in_progress", label: "در حال پیگیری" },
  { value: "completed", label: "تکمیل‌شده" },
  { value: "archived", label: "بایگانی‌شده" },
];

export const adminRoles: { value: AdminRole; label: string }[] = [
  { value: "manager", label: "مدیر" },
  { value: "admin", label: "ادمین" },
];
