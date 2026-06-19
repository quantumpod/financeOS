import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { isLocalAuthMode } from "@/lib/auth-mode";

const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/income(.*)",
  "/cleaning(.*)",
  "/expenses(.*)",
  "/debt(.*)",
  "/banking(.*)",
  "/taxes(.*)",
  "/advisor(.*)",
  "/documents(.*)",
  "/reports(.*)",
  "/freedom(.*)",
  "/billing(.*)",
  "/api/mobile(.*)"
]);

const middleware = isLocalAuthMode()
  ? function localMiddleware() {
      return NextResponse.next();
    }
  : clerkMiddleware(async (auth, request) => {
  if (isProtectedRoute(request)) {
    await auth.protect();
  }
});

export default middleware;

export const config = {
  matcher: ["/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)", "/(api|trpc)(.*)"]
};
