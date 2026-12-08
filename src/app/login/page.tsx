import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { LoginView } from "@/components/login-view";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return <Suspense fallback={<LoginView />}><Gate /></Suspense>;
}

async function Gate() {
  if (await getCurrentUser()) redirect("/");
  return <LoginView />;
}
