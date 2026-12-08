import { addShare, listShares } from "@/lib/documents";
import { getDb } from "@/lib/db";
import { parseJson, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { shareSchema } from "@/lib/validation";

type Params = { id: string };

export const GET = route<Params>(async (_request, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  return Response.json(await listShares(await getDb(), user.id, id));
});

export const POST = route<Params>(async (request, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const input = await parseJson(request, shareSchema);
  return Response.json(await addShare(await getDb(), user.id, id, input), { status: 201 });
});
