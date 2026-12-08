import { removeShare } from "@/lib/documents";
import { getDb } from "@/lib/db";
import { noContent, route } from "@/lib/http";
import { requireUser } from "@/lib/session";

export const DELETE = route<{ id: string; userId: string }>(async (_request, { params }) => {
  const user = await requireUser();
  const { id, userId } = await params;
  await removeShare(await getDb(), user.id, id, userId);
  return noContent();
});
