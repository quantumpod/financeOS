const profile = process.env.EAS_BUILD_PROFILE;

if (!profile) {
  console.log("Mobile environment validation skipped outside EAS Build.");
  process.exit(0);
}

const issues = [];
const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
const clerkKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim();

if (!apiUrl) issues.push("EXPO_PUBLIC_API_URL is required");
if (!clerkKey) issues.push("EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY is required");
if (profile === "production" && apiUrl) {
  try {
    if (new URL(apiUrl).protocol !== "https:") issues.push("EXPO_PUBLIC_API_URL must use HTTPS for production");
  } catch {
    issues.push("EXPO_PUBLIC_API_URL must be a valid URL");
  }
}

if (issues.length) {
  console.error(`Mobile environment validation failed for ${profile}:`);
  for (const issue of issues) console.error(`- ${issue}`);
  process.exit(1);
}

console.log(`Mobile environment is valid for ${profile}.`);
