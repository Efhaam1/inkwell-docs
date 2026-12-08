import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { Dashboard } from "@/components/dashboard/dashboard";

// cacheComponents is on: request-time data (cookies) must be read under <Suspense>.
export default function HomePage() {
  return <Suspense fallback={null}><Authed /></Suspense>;
}

async function Authed() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <Dashboard user={user} />;
}
