type Environment = Record<string, string | undefined>;

export type EnvironmentIssue = {
  variable: string;
  message: string;
};

const providerVariables = {
  stripe: [
    "STRIPE_SECRET_KEY",
    "STRIPE_WEBHOOK_SECRET",
    "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
    "STRIPE_PRICE_STARTER",
    "STRIPE_PRICE_PRO",
    "STRIPE_PRICE_BUSINESS"
  ],
  plaid: ["PLAID_CLIENT_ID", "PLAID_SECRET"],
  openai: ["OPENAI_API_KEY"],
  supabase: ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"]
} as const;

function value(env: Environment, key: string) {
  return env[key]?.trim() ?? "";
}

function requireValue(issues: EnvironmentIssue[], env: Environment, variable: string, message = "is required") {
  if (!value(env, variable)) issues.push({ variable, message });
}

function validUrl(input: string, protocols: string[]) {
  try {
    return protocols.includes(new URL(input).protocol);
  } catch {
    return false;
  }
}

export function inspectProductionEnvironment(env: Environment = process.env, options: { full?: boolean } = {}) {
  const issues: EnvironmentIssue[] = [];
  const authMode = value(env, "NEXT_PUBLIC_AUTH_MODE") || value(env, "AUTH_MODE");

  requireValue(issues, env, "DATABASE_URL");
  if (value(env, "DATABASE_URL") && !validUrl(value(env, "DATABASE_URL"), ["postgres:", "postgresql:"])) {
    issues.push({ variable: "DATABASE_URL", message: "must be a PostgreSQL URL" });
  }

  requireValue(issues, env, "NEXT_PUBLIC_APP_URL");
  if (value(env, "NEXT_PUBLIC_APP_URL") && !validUrl(value(env, "NEXT_PUBLIC_APP_URL"), ["https:"])) {
    issues.push({ variable: "NEXT_PUBLIC_APP_URL", message: "must use HTTPS in production" });
  }

  if (authMode === "local") {
    issues.push({ variable: "NEXT_PUBLIC_AUTH_MODE", message: "cannot be local in production" });
  }

  for (const variable of ["NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "CLERK_SECRET_KEY", "CLERK_WEBHOOK_SECRET"]) {
    requireValue(issues, env, variable);
  }

  requireValue(issues, env, "ENCRYPTION_KEY", "is required and must be at least 32 characters");
  if (value(env, "ENCRYPTION_KEY") && value(env, "ENCRYPTION_KEY").length < 32) {
    issues.push({ variable: "ENCRYPTION_KEY", message: "must be at least 32 characters" });
  }

  requireValue(issues, env, "CRON_SECRET", "is required and must be at least 32 characters");
  if (value(env, "CRON_SECRET") && value(env, "CRON_SECRET").length < 32) {
    issues.push({ variable: "CRON_SECRET", message: "must be at least 32 characters" });
  }

  if (options.full) {
    for (const variables of Object.values(providerVariables)) {
      for (const variable of variables) requireValue(issues, env, variable, "is required for a full launch");
    }
    if (value(env, "SUPABASE_URL") && !validUrl(value(env, "SUPABASE_URL"), ["https:"])) {
      issues.push({ variable: "SUPABASE_URL", message: "must use HTTPS" });
    }
  }

  return { ok: issues.length === 0, issues };
}

export function getRuntimeEnvironmentStatus(env: Environment = process.env) {
  const localAuth = value(env, "NEXT_PUBLIC_AUTH_MODE") === "local" || value(env, "AUTH_MODE") === "local";
  const database = Boolean(value(env, "DATABASE_URL"));
  const authentication = localAuth || ["NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "CLERK_SECRET_KEY"].every((key) => Boolean(value(env, key)));
  const appUrl = value(env, "NEXT_PUBLIC_APP_URL");
  const application = Boolean(appUrl && validUrl(appUrl, ["http:", "https:"]));
  const core = database && authentication && application;

  return {
    core,
    localAuth,
    providers: {
      stripe: providerVariables.stripe.slice(0, 3).every((key) => Boolean(value(env, key))),
      plaid: providerVariables.plaid.every((key) => Boolean(value(env, key))),
      openai: providerVariables.openai.every((key) => Boolean(value(env, key))),
      supabase: providerVariables.supabase.every((key) => Boolean(value(env, key)))
    }
  };
}
