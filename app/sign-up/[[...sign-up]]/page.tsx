import { SignUp } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { isLocalAuthMode } from "@/lib/auth-mode";

export default function SignUpPage() {
  if (isLocalAuthMode()) {
    redirect("/dashboard");
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" afterSignUpUrl="/dashboard" />
    </main>
  );
}
