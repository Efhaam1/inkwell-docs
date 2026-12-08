import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { DocumentLoader } from "@/components/editor/document-loader";

export default function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={null}><Authed params={params} /></Suspense>;
}

async function Authed({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, user] = await Promise.all([params, getCurrentUser()]);
  if (!user) redirect("/login");
  return <DocumentLoader id={id} user={user} />;
}
