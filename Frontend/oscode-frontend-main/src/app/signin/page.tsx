import { SignInPanel } from "@/features/auth/sign-in-panel";
import { Suspense } from "react";

export default function SignInPage() {
  return <Suspense fallback={<main className="min-h-svh bg-[var(--color-background)]"/>}><SignInPanel /></Suspense>;
}
