import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { getResetEmail } from "@/lib/auth/user";

export const metadata: Metadata = { title: "Set a new password" };

export default function ResetPasswordPage() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold tracking-tight">Set a new password</h1>
      <Suspense fallback={<div className="h-52 animate-pulse rounded-lg bg-sunken" />}>
        <ResetPasswordContent />
      </Suspense>
    </div>
  );
}

/** The form, or back to asking for a link if this session didn't come from one. */
async function ResetPasswordContent() {
  const email = await getResetEmail();
  if (!email) redirect("/forgot-password?error=link");

  return (
    <>
      <p className="-mt-4 text-sm break-words text-muted-foreground">For {email}</p>
      <ResetPasswordForm email={email} />
    </>
  );
}
