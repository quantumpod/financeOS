import { Configuration, PlaidApi, PlaidEnvironments } from "plaid";

let plaid: PlaidApi | null = null;

export function getPlaid() {
  if (!process.env.PLAID_CLIENT_ID || !process.env.PLAID_SECRET) {
    throw new Error("PLAID_CLIENT_ID and PLAID_SECRET are required for banking sync.");
  }

  const env = process.env.PLAID_ENV ?? "sandbox";
  plaid ??= new PlaidApi(
    new Configuration({
      basePath: PlaidEnvironments[env as keyof typeof PlaidEnvironments],
      baseOptions: {
        headers: {
          "PLAID-CLIENT-ID": process.env.PLAID_CLIENT_ID,
          "PLAID-SECRET": process.env.PLAID_SECRET
        }
      }
    })
  );

  return plaid;
}
