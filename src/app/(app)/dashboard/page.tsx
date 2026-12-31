import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/hisab/page-skeleton";
import { HomeScreen } from "@/components/screens/home-screen";
import { getCurrentUser } from "@/lib/auth/user";
import { getCurrentHour, getSnapshot, getToday } from "@/lib/data";

export const metadata: Metadata = { title: "Home" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton home />}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  const [snapshot, today, hour, user] = await Promise.all([getSnapshot(), getToday(), getCurrentHour(), getCurrentUser()]);
  return <HomeScreen snapshot={snapshot} today={today} hour={hour} name={user?.name ?? null} />;
}
