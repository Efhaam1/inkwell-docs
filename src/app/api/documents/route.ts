import { createDocument, listDocuments } from "@/lib/documents";
import { getDb } from "@/lib/db";
import { parseJson, route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { createDocumentSchema } from "@/lib/validation";

export const GET = route(async () => {
  const user = await requireUser();
  return Response.json(await listDocuments(await getDb(), user.id));
});

export const POST = route(async (request) => {
  const user = await requireUser();
  const input = await parseJson(request, createDocumentSchema);
  return Response.json(await createDocument(await getDb(), user.id, input), { status: 201 });
});
