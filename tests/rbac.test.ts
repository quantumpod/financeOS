import { Role } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { assertPermission, can, clerkRoleToRole } from "@/lib/rbac";

describe("role based access control", () => {
  it("allows finance writes only for elevated finance roles", () => {
    expect(can(Role.OWNER, "finance:write")).toBe(true);
    expect(can(Role.ADMIN, "finance:write")).toBe(true);
    expect(can(Role.ACCOUNTANT, "finance:write")).toBe(true);
    expect(can(Role.MEMBER, "finance:write")).toBe(false);
  });

  it("keeps billing and team management restricted", () => {
    expect(can(Role.OWNER, "billing:manage")).toBe(true);
    expect(can(Role.ADMIN, "billing:manage")).toBe(false);
    expect(can(Role.ADMIN, "team:manage")).toBe(true);
    expect(can(Role.ACCOUNTANT, "team:manage")).toBe(false);
  });

  it("throws when a role lacks a required permission", () => {
    expect(() => assertPermission(Role.MEMBER, "finance:write")).toThrow("Missing permission: finance:write");
  });

  it("maps Clerk organization roles to application roles", () => {
    expect(clerkRoleToRole("org:admin")).toBe(Role.ADMIN);
    expect(clerkRoleToRole("org:accountant")).toBe(Role.ACCOUNTANT);
    expect(clerkRoleToRole("org:member")).toBe(Role.MEMBER);
    expect(clerkRoleToRole("org:owner")).toBe(Role.OWNER);
  });
});
