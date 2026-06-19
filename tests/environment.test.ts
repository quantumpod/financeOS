import { describe, expect, it } from "vitest";
import { getRuntimeEnvironmentStatus, inspectProductionEnvironment } from "@/lib/environment";

const coreEnvironment = {
  DATABASE_URL: "postgresql://user:password@db.example.com:5432/financeos",
  NEXT_PUBLIC_APP_URL: "https://financeos.example.com",
  NEXT_PUBLIC_AUTH_MODE: "clerk",
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_example",
  CLERK_SECRET_KEY: "sk_test_example",
  CLERK_WEBHOOK_SECRET: "whsec_example",
  ENCRYPTION_KEY: "a".repeat(32),
  CRON_SECRET: "b".repeat(32)
};

describe("production environment", () => {
  it("accepts a valid core environment", () => {
    expect(inspectProductionEnvironment(coreEnvironment)).toEqual({ ok: true, issues: [] });
  });

  it("rejects local auth and insecure application URLs", () => {
    const report = inspectProductionEnvironment({ ...coreEnvironment, NEXT_PUBLIC_AUTH_MODE: "local", NEXT_PUBLIC_APP_URL: "http://localhost:3000" });
    expect(report.ok).toBe(false);
    expect(report.issues.map((issue) => issue.variable)).toEqual(expect.arrayContaining(["NEXT_PUBLIC_AUTH_MODE", "NEXT_PUBLIC_APP_URL"]));
  });

  it("requires providers only for full launch validation", () => {
    expect(inspectProductionEnvironment(coreEnvironment, { full: true }).issues.map((issue) => issue.variable)).toContain("OPENAI_API_KEY");
  });

  it("allows local runtime readiness without Clerk secrets", () => {
    const status = getRuntimeEnvironmentStatus({ DATABASE_URL: coreEnvironment.DATABASE_URL, NEXT_PUBLIC_APP_URL: "http://localhost:3000", NEXT_PUBLIC_AUTH_MODE: "local" });
    expect(status.core).toBe(true);
    expect(status.localAuth).toBe(true);
  });
});
