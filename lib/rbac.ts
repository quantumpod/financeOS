import { Role } from "@prisma/client";

export type Permission =
  | "dashboard:read"
  | "finance:read"
  | "finance:write"
  | "documents:write"
  | "advisor:write"
  | "team:manage"
  | "billing:manage"
  | "reports:export";

const permissions: Record<Role, Permission[]> = {
  OWNER: [
    "dashboard:read",
    "finance:read",
    "finance:write",
    "documents:write",
    "advisor:write",
    "team:manage",
    "billing:manage",
    "reports:export"
  ],
  ADMIN: [
    "dashboard:read",
    "finance:read",
    "finance:write",
    "documents:write",
    "advisor:write",
    "team:manage",
    "reports:export"
  ],
  ACCOUNTANT: ["dashboard:read", "finance:read", "finance:write", "reports:export"],
  MEMBER: ["dashboard:read", "finance:read", "documents:write", "advisor:write"]
};

export function can(role: Role, permission: Permission) {
  return permissions[role].includes(permission);
}

export function assertPermission(role: Role, permission: Permission) {
  if (!can(role, permission)) {
    throw new Error(`Missing permission: ${permission}`);
  }
}

export function clerkRoleToRole(orgRole?: string | null): Role {
  switch (orgRole) {
    case "org:admin":
      return Role.ADMIN;
    case "org:accountant":
      return Role.ACCOUNTANT;
    case "org:member":
      return Role.MEMBER;
    default:
      return Role.OWNER;
  }
}
