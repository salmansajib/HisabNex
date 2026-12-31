import type { Metadata } from "next";

import { AuthForm } from "@/components/auth/auth-form";
import { ForgetCopy } from "@/components/offline/forget-copy";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
        <p className="text-sm text-muted-foreground">Sign in to see your ledger and expenses.</p>
      </div>
      <AuthForm />
      <ForgetCopy />
    </div>
  );
}
