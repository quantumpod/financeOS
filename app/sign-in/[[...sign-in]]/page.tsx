import { SignIn } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { isLocalAuthMode } from "@/lib/auth-mode";

export default function SignInPage() {
  if (isLocalAuthMode()) {
    redirect("/dashboard");
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" afterSignInUrl="/dashboard" />
    </main>
  );
}
