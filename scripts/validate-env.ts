import { inspectProductionEnvironment } from "../lib/environment";

const full = process.argv.includes("--full");
const report = inspectProductionEnvironment(process.env, { full });

if (!report.ok) {
  console.error(`Production environment validation failed (${full ? "full launch" : "core"}):`);
  for (const issue of report.issues) console.error(`- ${issue.variable} ${issue.message}`);
  process.exitCode = 1;
} else {
  console.log(`Production environment is valid (${full ? "full launch" : "core"}).`);
}
