import { SetMetadata } from "@nestjs/common";

export const PUBLIC_ROUTE = "codoven:public";
export const ROLES = "codoven:roles";
export const Public = () => SetMetadata(PUBLIC_ROUTE, true);
export const Roles = (...roles: ("manager" | "admin")[]) => SetMetadata(ROLES, roles);
