import { getDb } from "@/lib/db";
import { route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { listOtherUsers } from "@/lib/users";

export const GET = route(async () => {
  const user = await requireUser();
  return Response.json({ users: await listOtherUsers(await getDb(), user.id) });
});
